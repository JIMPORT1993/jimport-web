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
  selectedItems: new Set(), prompt: ''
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
const imageUrl = path => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
function productState(p) {
  const c=state.campaigns.find(x=>x.product_id===p.id);
  if(c&&c.status!=='archived')return c.status;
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
function setPreview(blob) {
  revokePreview();
  state.imageBlob=blob||null;
  state.imageDirty=!!blob;
  const preview=$('aiCampaignPreview');
  if(blob){state.imageObjectUrl=URL.createObjectURL(blob);preview.src=state.imageObjectUrl;preview.hidden=false;$('aiCampaignImageState').textContent='Imagen cargada. Revisa que el producto y el logo sean correctos y que no aparezcan precios.';}
  else {preview.removeAttribute('src');preview.hidden=true;$('aiCampaignImageState').textContent='Todavía no has importado una imagen.';}
  updateButtons();
}
function updateButtons() {
  const hasProduct=!!state.activeProduct, hasImage=!!state.imageBlob;
  $('aiCampaignGenerate').disabled=!hasProduct||state.busy;
  $('aiCampaignCopyPrompt').disabled=!hasProduct||state.busy;
  $('aiCampaignChoose').disabled=!hasProduct||state.busy;
  $('aiCampaignPaste').disabled=!hasProduct||state.busy;
  $('aiCampaignPhotoRef').disabled=!hasProduct||state.busy;
  $('aiCampaignLogoRef').disabled=state.busy;
  $('aiCampaignClear').disabled=!hasImage||state.busy;
  $('aiCampaignSave').disabled=!hasProduct||!hasImage||state.busy||(!state.imageDirty&&!state.metaDirty);
  const c=state.activeCampaign;
  $('aiCampaignApprove').disabled=!c||c.status!=='generated'||state.busy||!hasImage||state.imageDirty||state.metaDirty||!$('aiCampaignNoPrice').checked;
  $('aiCampaignPublishFB').disabled=!c||c.status==='generated'||c.facebook_status==='published'||c.facebook_status==='publishing'||c.facebook_status==='uncertain'||!hasImage||state.imageDirty||state.metaDirty||state.busy;
  $('aiCampaignPublishIG').disabled=!c||c.status==='generated'||c.instagram_status==='published'||c.instagram_status==='publishing'||c.instagram_status==='uncertain'||!hasImage||state.imageDirty||state.metaDirty||state.busy;
  const link=c&&c.status!=='generated'?campaignUrl(c.id):'';
  $('aiCampaignPublicLink').value=link;
  $('aiCampaignCopyLink').disabled=!link;
  $('aiCampaignOpenLink').hidden=!link;
  if(link)$('aiCampaignOpenLink').href=link;else $('aiCampaignOpenLink').removeAttribute('href');
  $('aiCampaignFacebookState').textContent=channelLabel(c?.facebook_status);
  $('aiCampaignInstagramState').textContent=channelLabel(c?.instagram_status);
  $('aiCampaignFacebookState').className='badge '+statusClass(c?.facebook_status);
  $('aiCampaignInstagramState').className='badge '+statusClass(c?.instagram_status);
}
function updateCounts() {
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
    const campaign=state.campaigns.find(c=>c.product_id===product.id);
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
function selectedProductItems() {
  const ids=[state.activeProduct?.id,...[...state.selectedItems].filter(id=>id!==state.activeProduct?.id)].filter(Boolean).slice(0,8);
  return ids.map(id=>productById(id)).filter(Boolean);
}
function renderCarouselOptions() {
  const box=$('aiCarouselProducts');if(!box)return;box.replaceChildren();
  const q=$('aiCarouselSearch').value.toLocaleLowerCase('es');
  for(const p of state.products.filter(x=>x.id!==state.activeProduct?.id&&(!q||(x.title+' '+x.brand).toLocaleLowerCase('es').includes(q)))){
    const label=document.createElement('label');label.className='ai-carousel-option';
    const input=document.createElement('input');input.type='checkbox';input.checked=state.selectedItems.has(p.id);input.disabled=state.selectedItems.size>=8&&!input.checked;
    input.addEventListener('change',()=>{if(input.checked){if(state.selectedItems.size>=8){input.checked=false;return;}state.selectedItems.add(p.id);}else state.selectedItems.delete(p.id);state.metaDirty=true;syncPrompt();renderSelectedCarousel();updateButtons();});
    const image=document.createElement('img');image.src=p.image_link;image.alt=p.title;image.loading='lazy';
    const text=document.createElement('span');text.textContent=p.title;const small=document.createElement('small');small.textContent=p.brand||'JIMPORT';text.append(small);
    label.append(input,image,text);box.append(label);
  }
  renderSelectedCarousel();
}
function renderSelectedCarousel() {
  const box=$('aiCarouselPreview');if(!box)return;box.replaceChildren();
  const ids=[state.activeProduct?.id,...[...state.selectedItems].filter(id=>id!==state.activeProduct?.id)].filter(Boolean);
  if(!ids.length){box.textContent='Selecciona productos para crear el carrusel.';return;}
  ids.forEach((id,index)=>{
    const p=productById(id);if(!p)return;
    const chip=document.createElement('div');chip.className='ai-carousel-chip';
    const img=document.createElement('img');img.src=p.image_link;img.alt=p.title;
    const title=document.createElement('span');title.textContent=(index+1)+'. '+p.title;
    chip.append(img,title);
    if(index>0){
      const controls=document.createElement('div');controls.className='order-controls';
      const up=document.createElement('button');up.type='button';up.textContent='↑';up.title='Mover antes';up.disabled=index===1;
      up.onclick=()=>moveCarouselItem(id,-1);
      const down=document.createElement('button');down.type='button';down.textContent='↓';down.title='Mover después';down.disabled=index===ids.length-1;
      down.onclick=()=>moveCarouselItem(id,1);
      const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.title='Quitar del carrusel';
      remove.onclick=()=>{state.selectedItems.delete(id);state.metaDirty=true;renderCarouselOptions();syncPrompt();updateButtons();};
      controls.append(up,down,remove);chip.append(controls);
    }else{
      const main=document.createElement('small');main.textContent='Principal';chip.append(main);
    }
    box.append(chip);
  });
}
function moveCarouselItem(id,delta) {
  const ids=[...state.selectedItems].filter(x=>x!==state.activeProduct?.id);
  const index=ids.indexOf(id),next=index+delta;
  if(index<0||next<0||next>=ids.length)return;
  [ids[index],ids[next]]=[ids[next],ids[index]];
  state.selectedItems=new Set([state.activeProduct.id,...ids]);
  state.metaDirty=true;renderCarouselOptions();syncPrompt();updateButtons();
}
function buildPrompt() {
  const p=state.activeProduct;if(!p)return '';
  const related=selectedProductItems().slice(1).map(x=>x.title).join(', ')||'No hay productos adicionales seleccionados';
  return [
    'Actúa como director de arte publicitario senior para JIMPORT Ecuador.',
    'Genera UNA IMAGEN final de publicidad profesional, lista para Instagram y Facebook, formato vertical 4:5 (1080 × 1350 o equivalente de alta resolución).',
    'Usa la fotografía real del producto principal y el archivo adjunto del logo original de JIMPORT como referencias obligatorias separadas. Conserva el producto exacto: forma, conectores, materiales, marca, proporciones y componentes. No redibujes el logo.',
    'DIRECCIÓN ARTÍSTICA: editorial tecnológico de alta gama, composición profesional, producto protagonista grande, iluminación de estudio y escena relacionada con su utilidad real. Diseño único, elegante y convincente.',
    'REGLA ABSOLUTA: no incluyas precios, valores, símbolos monetarios, descuentos, cuotas ni porcentajes. No inventes características, compatibilidades, disponibilidad, garantías o certificaciones. No agregues productos que no sean el protagonista.',
    'Texto: titular breve específico, una línea comercial y hasta dos características verificadas. Incluye discretamente jimport-web.vercel.app. Español natural y correcto. Usa el logo original una sola vez, sin duplicarlo.',
    'Producto principal: '+p.title+'. Marca: '+(p.brand||'JIMPORT')+'. Información confirmada: '+clean(p.description)+'.',
    'Productos relacionados que aparecerán DESPUÉS en el carrusel web, no dentro del flyer: '+related+'.',
    'La imagen es una sola portada publicitaria; el carrusel de productos se construirá aparte en la página web de JIMPORT.'
  ].join('\n\n');
}
function syncPrompt() {
  state.prompt=buildPrompt();
  $('aiCampaignPrompt').value=state.prompt;
  $('aiCampaignGenerate').disabled=!state.activeProduct||state.busy;
  $('aiCampaignCopyPrompt').disabled=!state.activeProduct||state.busy;
}
async function copyPrompt(openChat=true) {
  syncPrompt();if(!state.prompt)return;
  const chatWindow=openChat?window.open('https://chatgpt.com/','_blank','noopener,noreferrer'):null;
  try{await navigator.clipboard.writeText(state.prompt);setMessage(openChat?'Prompt copiado. Adjunta la foto real y el logo original en ChatGPT, genera el flyer y vuelve para importarlo.':'Prompt copiado.');}
  catch{ $('aiCampaignPrompt').focus();$('aiCampaignPrompt').select();setMessage('No se pudo copiar automáticamente. Copia el texto seleccionado y pégalo en ChatGPT.',true);if(chatWindow)chatWindow.close();}
}
function productCaption(p) {
  const desc=clean(p.description).slice(0,240);
  return [p.title,desc,'Consulta características y disponibilidad en nuestro catálogo.', 'JIMPORT Ecuador · Tecnología premium'].filter(Boolean).join('\n\n').slice(0,1800);
}
async function selectProduct(id,force=false) {
  const p=productById(id);if(!p)return;
  if(!force&&state.activeProduct?.id===id)return;
  if(state.activeProduct&&(state.activeProduct.id!==id||force)&&(state.imageDirty||state.metaDirty)){
    if(!confirm('Hay cambios sin guardar en la campaña actual. ¿Descartarlos y cambiar de producto?')){
      $('aiCampaignProduct').value=state.activeProduct.id;return;
    }
  }
  state.activeProduct=p;state.activeCampaign=state.campaigns.find(c=>c.product_id===id)||null;
  state.selectedItems=new Set([id]);state.items=[];
  $('aiCampaignProduct').value=id;
  $('aiCampaignCaption').value=state.activeCampaign?.caption||productCaption(p);
  $('aiCampaignNoPrice').checked=false;
  if(state.activeCampaign){
    try{
      const {data,error}=await db.from('jimport_ai_campaign_items').select('*').eq('campaign_id',state.activeCampaign.id).order('position');
      if(error)throw error;state.items=data||[];
      state.selectedItems=new Set(state.items.map(x=>x.product_id));
      $('aiCampaignCaption').value=state.activeCampaign.caption||productCaption(p);
      const url=imageUrl(state.activeCampaign.image_path);
      const response=await fetch(url);if(!response.ok)throw Error('No se pudo recuperar la imagen guardada.');
      setPreview(await response.blob());state.imageDirty=false;state.metaDirty=false;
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
  for(const c of campaignRows){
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
    ctx.drawImage(image,(1080-w)/2,(1350-h)/2,w,h);
    for(const quality of [.91,.86,.8,.74,.68]){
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
  if(!state.activeProduct||!state.imageBlob||state.busy)return;
  state.busy=true;updateButtons();$('aiCampaignSave').textContent='Guardando imagen…';
  let path=null,rowSaved=false;
  try{
    const p=state.activeProduct,blob=await normalizeImage(state.imageBlob),hash=await sha256(blob);
    const id=state.activeCampaign?.status==='generated'?state.activeCampaign.id:crypto.randomUUID();
    path='campaigns/'+p.id+'/'+id+'.jpg';
    const {error:uploadError}=await db.storage.from(BUCKET).upload(path,blob,{contentType:'image/jpeg',upsert:true});
    if(uploadError)throw uploadError;
    const row={
      product_id:p.id,title:p.title,caption:$('aiCampaignCaption').value.trim()||productCaption(p),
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
    state.campaigns=[campaign,...state.campaigns.filter(x=>x.id!==campaign.id)];
    const itemRows=selectedProductItems().map((item,index)=>({
      product_id:item.id,position:index,title_snapshot:item.title,brand_snapshot:item.brand||'',
      description_snapshot:clean(item.description),image_url:item.image_link,product_url:item.link
    }));
    const {error:itemError}=await db.rpc('jimport_ai_campaign_replace_items',{p_campaign_id:campaign.id,p_items:itemRows});
    if(itemError)throw itemError;
    state.imageBlob=blob;state.imageDirty=false;state.metaDirty=false;state.activeCampaign=campaign;
    $('aiCampaignImageState').textContent='Imagen guardada en la nube · 1080 × 1350 · sin precio.';
    setMessage('Imagen generada y guardada. El producto salió de Pendientes y ahora aparece en Imagen generada.');
    updateCounts();renderProductList();renderHistory();updateButtons();
  }catch(e){
    if(path&&!rowSaved)await db.storage.from(BUCKET).remove([path]);
    if(rowSaved){updateCounts();renderProductList();renderHistory();updateButtons();}
    setMessage('No se pudo guardar la campaña: '+e.message+'. Si la imagen ya se guardó, puedes volver a pulsar Guardar para completar el carrusel.',true);
  }finally{state.busy=false;$('aiCampaignSave').textContent='Guardar imagen generada';updateButtons();}
}
async function approveCampaign() {
  const c=state.activeCampaign;if(!c||c.status!=='generated'||state.busy)return;
  if(!$('aiCampaignNoPrice').checked){setMessage('Confirma que revisaste la imagen y que no tiene precios.',true);return;}
  if(!confirm('¿Aprobar esta imagen y el carrusel de productos? Después podrás publicar por separado en Facebook e Instagram.'))return;
  state.busy=true;updateButtons();
  try{
    const {data,error}=await db.from('jimport_ai_campaigns').update({
      status:'approved',caption:$('aiCampaignCaption').value.trim()||c.caption,facebook_status:'ready',instagram_status:'ready',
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
async function publishChannel(channel) {
  const c=state.activeCampaign;if(!c||!['approved','partially_published'].includes(c.status)||state.busy)return;
  const key=channel==='Facebook'?'facebook_status':'instagram_status';
  const idKey=channel==='Facebook'?'facebook_post_id':'instagram_post_id';
  const dateKey=channel==='Facebook'?'facebook_published_at':'instagram_published_at';
  if(c[key]==='published'){setMessage(channel+' ya está publicado.');return;}
  if(c[key]==='uncertain'){setMessage('El resultado de '+channel+' es incierto. Comprueba la red social antes de intentar otra publicación.',true);return;}
  if(!confirm('¿Publicar esta imagen en '+channel+'? Se enviará ahora a la cuenta conectada.'))return;
  state.busy=true;updateButtons();
  let apiAttempted=false;
  try{
    const editedCaption=$('aiCampaignCaption').value.trim()||c.caption||'';
    const {error:markError}=await db.from('jimport_ai_campaigns').update({[key]:'publishing',caption:editedCaption,status:c.facebook_status==='published'||c.instagram_status==='published'?'partially_published':'approved',updated_at:new Date().toISOString()}).eq('id',c.id);
    if(markError)throw markError;
    const response=await fetch(imageUrl(c.image_path),{cache:'no-store'});if(!response.ok)throw Error('No se pudo recuperar la imagen guardada.');
    const jpeg=await normalizeImage(await response.blob());
    const caption=($('aiCampaignCaption').value.trim()||c.caption||'').slice(0,1800)+'\n\nDescubre los productos aquí: '+campaignUrl(c.id);
    const headers=await authHeaders();
    apiAttempted=true;
    const api=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({
      action:'publish',platform:channel,job:c.id,caption,image:await blobToDataUrl(jpeg)
    })});
    const payload=await api.json().catch(()=>({}));
    if(!api.ok){
      const uncertain=[409,502,504].includes(api.status);
      const next=uncertain?'uncertain':'failed';
      await db.from('jimport_ai_campaigns').update({[key]:next,last_error:payload.error||'No se pudo confirmar la publicación.',updated_at:new Date().toISOString()}).eq('id',c.id);
      throw Error((payload.error||'Error de publicación')+(uncertain?' Revisa '+channel+' antes de cualquier reintento.':''));
    }
    const update={
      [key]:'published',[idKey]:String(payload.id||''),[dateKey]:new Date().toISOString(),
      updated_at:new Date().toISOString(),last_error:null
    };
    const other=channel==='Facebook'?c.instagram_status:c.facebook_status;
    update.status=other==='published'?'published':'partially_published';
    const {data,error}=await db.from('jimport_ai_campaigns').update(update).eq('id',c.id).select('*').single();
    if(error)throw error;
    state.activeCampaign=data;state.campaigns=[data,...state.campaigns.filter(x=>x.id!==data.id)];
    setMessage(channel+' publicado y confirmado. ID: '+payload.id+'.');
    updateCounts();renderProductList();renderHistory();updateButtons();
  }catch(e){
    if(!apiAttempted){
      await db.from('jimport_ai_campaigns').update({[key]:'failed',last_error:e.message,updated_at:new Date().toISOString()}).eq('id',c.id).eq(key,'publishing');
    }else{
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
function renderHistory() {
  const box=$('aiCampaignHistory');box.replaceChildren();
  if(!state.campaigns.length){const p=document.createElement('p');p.className='muted';p.textContent='Todavía no se han generado campañas. Los productos aparecerán aquí después de guardar su primera imagen.';box.append(p);return;}
  for(const c of state.campaigns.slice(0,80)){
    const p=productById(c.product_id),row=document.createElement('div');row.className='ai-history-item';
    const img=document.createElement('img');img.src=imageUrl(c.image_path);img.alt='Flyer '+c.title;img.loading='lazy';
    const info=document.createElement('div');const title=document.createElement('strong');title.textContent=p?.title||c.title;
    const date=document.createElement('small');date.textContent=new Date(c.created_at).toLocaleString('es-EC')+' · '+statusNames[c.status];
    const link=document.createElement('small');link.textContent=c.status==='generated'?'En revisión':campaignUrl(c.id);
    info.append(title,date,link);
    const channels=document.createElement('div');channels.className='ai-history-channels';
    for(const [name,status] of [['Facebook',c.facebook_status],['Instagram',c.instagram_status]]){
      const line=document.createElement('span');line.textContent=name+': '+channelLabel(status);line.className=statusClass(status);channels.append(line);
    }
    const open=document.createElement('button');open.type='button';open.textContent='Abrir campaña';open.onclick=()=>selectProduct(c.product_id);
    info.append(open);row.append(img,info,channels);box.append(row);
  }
  for(const [productId,legacy] of state.legacyQueue){
    if(state.campaigns.some(c=>c.product_id===productId))continue;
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
    row.append(img,info,channels);box.append(row);
  }
}
async function checkMeta() {
  try{
    const headers=await authHeaders();
    const r=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'status'})});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(data.error||'No se pudo consultar Meta.');
    const fb=!!data.networks?.Facebook,ig=!!data.networks?.Instagram;
    setMessage('Conexión Meta: Facebook '+(fb?'conectado':'pendiente')+' · Instagram '+(ig?'conectado':'pendiente')+'. '+(data.account||'Configura Meta si todavía no está conectado.'));
  }catch(e){setMessage('No se pudo comprobar Meta: '+e.message,true);}
}
async function copyCampaignLink() {
  const link=$('aiCampaignPublicLink').value;if(!link)return;
  try{await navigator.clipboard.writeText(link);setMessage('Enlace del carrusel copiado.');}
  catch{ $('aiCampaignPublicLink').focus();$('aiCampaignPublicLink').select();setMessage('Selecciona y copia el enlace.');}
}
function setBusyFile(v){state.busy=v;updateButtons();}
function importFile(file) {
  if(!file)return;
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
  $('aiCampaignMetaStatus').textContent='Comprobando variables y conexión de Meta…';
  try{
    const headers=await authHeaders();
    const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'status'})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'No se pudo consultar Meta.');
    const fb=data.networks?.Facebook?'Conectado':'Pendiente';
    const ig=data.networks?.Instagram?'Conectado':'Pendiente';
    const setup=data.setup||{};
    const details=[];
    if(setup.missing?.length)details.push('Faltan en Vercel: '+setup.missing.join(', '));
    if(setup.appId)details.push('App ID: '+setup.appId);
    if(setup.appDomain)details.push('Dominio que Meta debe permitir: '+setup.appDomain);
    if(setup.redirectUri)details.push('URI OAuth exacta: '+setup.redirectUri);
    const connection=data.account?'Página autorizada: '+data.account:'Todavía no hay una página Meta autorizada.';
    $('aiCampaignMetaStatus').textContent='Facebook: '+fb+' · Instagram: '+ig+' · '+connection+(details.length?' · '+details.join(' · '):'');
    if(!setup.ready)$('aiCampaignMetaStatus').textContent+=' · Completa las variables privadas indicadas antes de conectar.';
    else if(!data.account)$('aiCampaignMetaStatus').textContent+=' · En Meta configura App Domains y la URI OAuth exacta indicada aquí.';
    if(data.account&&!data.networks?.Instagram)$('aiCampaignMetaStatus').textContent+=' · La página está conectada, pero Meta no detectó una cuenta Instagram profesional vinculada a esa página.';
  }catch(e){$('aiCampaignMetaStatus').textContent='No se pudo comprobar Meta: '+e.message;}
}

function handleMetaCallback() {
  const params=new URLSearchParams(location.search);
  const result=params.get('meta');
  if(!result)return;
  const reason=params.get('reason');
  const messages={
    cancelled:'Cancelaste la autorización de Meta.',
    config:'La autorización volvió, pero faltan variables privadas o tienen formato incorrecto en Vercel.',
    state:'La autorización venció. Vuelve a pulsar Conectar Meta.',
    page_not_found:'Meta autorizó la app, pero no encontró la página cuyo ID está configurado en FB_PAGE_ID.',
    permission:'Meta no entregó un token de página. Revisa los permisos y que tu usuario tenga acceso para crear contenido.',
    meta_api:'Meta rechazó una solicitud de autorización. Revisa el producto Facebook Login y los permisos solicitados.',
    unknown:'No se pudo completar la autorización. Vuelve a comprobar la configuración.'
  };
  if(result==='connected'){
    $('aiCampaignMetaStatus').textContent=params.get('instagram')==='missing'
      ?'Facebook autorizado. Meta no detectó Instagram profesional vinculado a la página; revisa la vinculación en Meta Business Suite.'
      :'Autorización de Meta completada. Comprobando Facebook e Instagram…';
    checkMetaStatus();
  }else{
    $('aiCampaignMetaStatus').textContent=messages[reason]||messages.unknown;
  }
  params.delete('meta');params.delete('reason');params.delete('instagram');
  const query=params.toString();
  window.history.replaceState({},document.title,location.pathname+(query?'?'+query:'')+location.hash);
}
async function connectMetaAccount() {
  const button=$('aiCampaignConnectMeta');button.disabled=true;
  try{
    const headers=await authHeaders();
    const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'connect-meta'})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.url)throw Error(data.error||'No se pudo iniciar la conexión.');
    location.href=data.url;
  }catch(e){$('aiCampaignMetaStatus').textContent='Conexión Meta pendiente: '+e.message;button.disabled=false;}
}
$('aiCampaignPhotoRef').addEventListener('click',()=>{
  const p=state.activeProduct;if(p)downloadReference(p.image_link,'JIMPORT-foto-'+p.title.replace(/[^a-z0-9_-]/gi,'-')+'.jpg');
});
$('aiCampaignLogoRef').addEventListener('click',()=>downloadReference('/assets/logo-jimport.png','JIMPORT-logo-original.png'));
$('aiCampaignCheckMeta').addEventListener('click',checkMetaStatus);
$('aiCampaignConnectMeta').addEventListener('click',connectMetaAccount);
$('aiCampaignProduct').addEventListener('change',e=>selectProduct(e.target.value));
$('aiCampaignSearch').addEventListener('input',renderProductList);
$('aiCampaignFilter').addEventListener('change',renderProductList);
$('aiCarouselSearch').addEventListener('input',renderCarouselOptions);
$('aiCampaignGenerate').addEventListener('click',()=>copyPrompt(true));
$('aiCampaignCopyPrompt').addEventListener('click',()=>copyPrompt(false));
$('aiCampaignChoose').addEventListener('click',()=>$('aiCampaignFile').click());
$('aiCampaignFile').addEventListener('change',e=>{importFile(e.target.files?.[0]);e.target.value='';});
$('aiCampaignPaste').addEventListener('click',async()=>{
  try{
    const items=await navigator.clipboard.read();
    for(const item of items){const type=['image/png','image/jpeg','image/webp'].find(t=>item.types.includes(t));if(type){importFile(await item.getType(type));return;}}
    setMessage('No hay una imagen en el portapapeles. Copia el flyer en ChatGPT primero.',true);
  }catch{setMessage('El navegador bloqueó el portapapeles. Descarga el flyer y usa Elegir imagen.',true);}
});
document.addEventListener('paste',e=>{
  if(!root.contains(document.activeElement))return;
  const file=Array.from(e.clipboardData?.items||[]).find(x=>x.kind==='file'&&x.type.startsWith('image/'))?.getAsFile();
  if(file){e.preventDefault();importFile(file);}
});
$('aiCampaignClear').addEventListener('click',()=>{setPreview(null);setMessage('Imagen retirada.');});
$('aiCampaignCaption').addEventListener('input',()=>{state.metaDirty=true;updateButtons();});
$('aiCampaignSave').addEventListener('click',saveCampaign);
$('aiCampaignApprove').addEventListener('click',approveCampaign);
$('aiCampaignNoPrice').addEventListener('change',updateButtons);
$('aiCampaignPublishFB').addEventListener('click',()=>publishChannel('Facebook'));
$('aiCampaignPublishIG').addEventListener('click',()=>publishChannel('Instagram'));
$('aiCampaignCopyLink').addEventListener('click',copyCampaignLink);
$('aiCampaignRefresh').addEventListener('click',()=>refreshCampaigns().catch(e=>setMessage('No se pudo actualizar: '+e.message,true)));
$('aiCampaignProductList').addEventListener('click',()=>{});
$('aiCampaignFilter').addEventListener('change',renderProductList);

(async()=>{
  try{
    const {data,error}=await db.rpc('jimport_is_admin');
    if(error||!data){setMessage('Inicia sesión como administrador para usar el catálogo social.',true);return;}
    await refreshCampaigns();
    handleMetaCallback();
    setMessage('Catálogo social listo. Los productos salen de Pendientes cuando guardas su imagen generada.');
  }catch(e){
    setMessage('No se pudo iniciar el módulo: '+e.message+'. Ejecuta JIMPORT_AI_IMAGE_CATALOG.sql en Supabase.',true);
  }
})();
})();
