(async()=>{
'use strict';
const $=id=>document.getElementById(id), $status=$('status'), cfg=window.JIMPORT_CONFIG;
if(!cfg||!window.supabase){$status.textContent='No se cargó la configuración del sitio.';return;}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let products=[], current=null, theme='editorial', custom=null, seq=0, ready=false, busy=false, realPhoto=null, logo=null, referenceBlob=null, photoBlob=null, referenceSeq=0, drafts=new Map(), queueRows=new Map(), customPrice=null;
const themes={editorial:{bg:'#ffffff',ink:'#101820',muted:'#59636b',accent:'#156a82',line:'#d8e0e4'},neon:{bg:'#17232e',ink:'#ffffff',muted:'#b9ccd7',accent:'#8de2df',line:'#45606e'},lux:{bg:'#efe8df',ink:'#292722',muted:'#67615b',accent:'#7d5e37',line:'#c8b9a6'}};
function parseCSV(text){let all=[],row=[],s='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(Boolean))all.push(row);row=[];s='';}else s+=c;}if(s||row.length){row.push(s);all.push(row);}const h=all.shift()||[];if(h[0])h[0]=h[0].replace(/^\uFEFF/,'');return all.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function controls(){ $('approve').disabled=!ready||busy||(current&&['published','review'].includes(stateFor(current.id))); $('download').disabled=!ready||busy; $('reference').disabled=!referenceBlob||busy; $('copyReference').disabled=!referenceBlob||busy; $('openChatGPT').disabled=!current||busy; $('prepareAll').disabled=!photoBlob||busy; $('prompt').disabled=!current||busy; $('copyPhoto').disabled=!photoBlob||busy; $('downloadPhoto').disabled=!photoBlob||busy; $('pasteFlyer').disabled=!current||busy; $('chooseFlyer').disabled=!current||busy; }
function img(url){return new Promise((res,rej)=>{const i=new Image();if(!url.startsWith('blob:'))i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>rej(new Error('No se pudo leer esa imagen. Elige otra foto o sube tu flyer.'));i.src=url;});}
async function productPhoto(url){
 try{return await img(url);}catch(e){
  if(!/^https:\/\//.test(url))throw e;
  try{
   const r=await fetch('/api/jimport-flyer-ai',{method:'POST',headers:await aiAuth(),body:JSON.stringify({action:'photo',url}),signal:AbortSignal.timeout(35000)});
   if(!r.ok)throw Error('No se pudo recuperar la fotografía.');
   const blob=await r.blob();if(!blob.type.startsWith('image/'))throw Error('No es una fotografía.');
   const local=URL.createObjectURL(blob);try{return await img(local);}finally{URL.revokeObjectURL(local);}
  }catch{throw Error('No se pudo cargar esta fotografía. Selecciona otra o usa Subir fotografía real.');}
 }
}
function clearRealPhoto(){if(realPhoto)URL.revokeObjectURL(realPhoto);realPhoto=null;$('realPhoto').value='';}
function rect(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function fit(s,w,start,min=22,weight=700){for(let n=start;n>=min;n-=2){ctx.font=(Math.round(weight/100)*100)+' '+n+'px Arial, sans-serif';if(ctx.measureText(s).width<=w)return n;}return min;}
function line(s,x,y,w,size,color,weight=700){fit(s,w,size,20,weight);ctx.fillStyle=color;const measured=ctx.measureText(s).width;ctx.save();ctx.translate(x,y);if(measured>w)ctx.scale(w/measured,1);ctx.fillText(s,0,0);ctx.restore();}
function wrap(s,w,size){let a=[],part='';ctx.font='800 '+size+'px Arial, sans-serif';for(const word of s.split(/\s+/)){let next=(part+' '+word).trim();if(ctx.measureText(next).width>w&&part){a.push(part);part=word;}else part=next;}if(part)a.push(part);return a;}
function contain(i,x,y,w,h){let k=Math.min(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*k,ih=i.naturalHeight*k;ctx.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
function cover(i,x,y,w,h){const k=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*k,ih=i.naturalHeight*k;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore();}
// Crop only white/transparent outer margins, never distort or erase product pixels.
function framedPhoto(i,x,y,w,h){
 const scale=Math.min(1,450/Math.max(i.naturalWidth,i.naturalHeight)), c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*scale));c.height=Math.max(1,Math.round(i.naturalHeight*scale));const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(i,0,0,c.width,c.height);
 let sx=0,sy=0,sw=i.naturalWidth,sh=i.naturalHeight;
 try{const a=q.getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height;const blank=(x,y)=>{const k=(y*W+x)*4;return a[k+3]<20||Math.min(a[k],a[k+1],a[k+2])>=238;};let edge=0,white=0;
 for(let X=0;X<W;X++){white+=blank(X,0)+blank(X,H-1);edge+=2;}for(let Y=0;Y<H;Y++){white+=blank(0,Y)+blank(W-1,Y);edge+=2;}
 if(white/edge>.97){let l=W,r=-1,t=H,b=-1;for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++)if(!blank(X,Y)){l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y);}
 if(r-l>W*.05&&b-t>H*.05){const pad=Math.max(3,Math.round(Math.max(r-l,b-t)*.06));l=Math.max(0,l-pad);t=Math.max(0,t-pad);r=Math.min(W,r+pad+1);b=Math.min(H,b+pad+1);sx=l/W*i.naturalWidth;sy=t/H*i.naturalHeight;sw=(r-l)/W*i.naturalWidth;sh=(b-t)/H*i.naturalHeight;}}}catch{}
 const k=Math.min(w/sw,h/sh);ctx.drawImage(i,sx,sy,sw,sh,x+(w-sw*k)/2,y+(h-sh*k)/2,sw*k,sh*k);
}
async function render(){syncPrompt();const id=++seq;ready=false;referenceBlob=null;photoBlob=null;controls();$('imageState').textContent='Preparando vista previa…';if(!current){ctx.clearRect(0,0,1080,1350);$('imageState').textContent='Selecciona un producto.';return;}const p=current,t=themes[theme];
try{
 const pic=await productPhoto(custom||realPhoto||$('photo').value);if(id!==seq)return;
 ctx.fillStyle=t.bg;ctx.fillRect(0,0,1080,1350);
 if(custom){contain(pic,0,0,1080,1350);if(logo&&$('logoOverlay').checked){const k=Math.min(1080/pic.naturalWidth,1350/pic.naturalHeight),w=pic.naturalWidth*k,h=pic.naturalHeight*k;contain(logo,(1080-w)/2+w*.05,(1350-h)/2+h*.025,w*.30,h*.10);}}
 else{
  // Editorial composition: no decorative bubbles, double frames or simulated buttons.
  if(logo)contain(logo,64,25,370,115);else line('JIMPORT',64,100,620,45,t.ink,800);line('ECUADOR  /  TECNOLOGÍA PREMIUM',64,163,950,23,t.muted,600);
  ctx.fillStyle=t.line;ctx.fillRect(64,185,952,2);
  ctx.fillStyle='#ffffff';ctx.fillRect(0,200,1080,702);
  framedPhoto(pic,70,226,940,650);
  const brand=(p.brand||'JIMPORT').toUpperCase();line(brand+'  /  '+($('headline').value.trim()||'Tecnología premium').toUpperCase(),64,952,952,25,t.accent,650);
  let sz=54,ln;for(;sz>=22;sz-=2){ln=wrap(p.title,952,sz);if(ln.length<=3)break;}
  ln.slice(0,3).forEach((l,j)=>line(l,64,1018+j*(sz+4),952,sz,t.ink,750));
  const price=$('price').checked?'$'+p.price.replace(' USD',''):'Ver precio online';line(price,64,1224,950,66,t.ink,750);
  ctx.fillStyle=t.line;ctx.fillRect(64,1260,952,2);
  line('jimport-web.vercel.app',64,1316,900,28,t.muted,550);
 }
 ready=true;prepareReference(id);$('imageState').textContent=custom?'Flyer importado · revisa antes de aprobar':'Ficha visual lista · foto real, sin deformación. El enlace compartible abre la ficha de tu web.';
}catch(e){if(id===seq)$('imageState').textContent=e.message;}finally{if(id===seq)controls();}
}
function shareURL(){return current?'https://jimport-web.vercel.app/api/social-product?id='+encodeURIComponent(current.id):'';}
function updateShare(){const a=$('openProduct');$('copyProduct').disabled=!current;$('shareFB').disabled=!current;a.hidden=!current;if(current)a.href=current.link;else a.removeAttribute('href');$('shareStatus').textContent='';}
$('copyProduct').onclick=async()=>{if(!current)return;try{await navigator.clipboard.writeText(shareURL());$('shareStatus').textContent='Enlace copiado. Pégalo en Facebook o en el sticker de enlace de una historia de Instagram.';}catch{$('shareStatus').textContent=shareURL();}};
$('shareFB').onclick=()=>{if(current)window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(shareURL()),'_blank','noopener,noreferrer');};
function clearCustom(){if(custom)URL.revokeObjectURL(custom);custom=null;customPrice=null;$('upload').value='';}
const labels={pending:'Falta flyer',requested:'En ChatGPT',generated:'Flyer generado',approved:'Aprobado',published:'Publicado',review:'En proceso / revisión'};
function stateFor(id){
 const row=queueRows.get(id);
 if(row?.facebook_status==='published'&&row?.instagram_status==='published')return 'published';
 if(row&&(row.facebook_status!=='pending'||row.instagram_status!=='pending'))return 'review';
 if(row?.approved_at)return 'approved';
 return drafts.get(id)?.stage||'pending';
}
const openDB=()=>new Promise((resolve,reject)=>{const q=indexedDB.open('jimport-social-drafts-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('drafts',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
async function draftTxn(mode,doRequest){
 const d=await openDB();try{return await new Promise((resolve,reject)=>{const t=d.transaction('drafts',mode),r=doRequest(t.objectStore('drafts'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error||r.error);t.onabort=()=>reject(t.error||Error('No se guardó el borrador'));});}finally{d.close();}
}
async function loadDrafts(){try{drafts=new Map((await draftTxn('readonly',s=>s.getAll())).map(x=>[x.id,x]));}catch(e){$('aiState').textContent='No se puede acceder al registro local en este navegador.';}}
async function saveDraft(record){await draftTxn('readwrite',s=>s.put(record));drafts.set(record.id,record);refreshProgress();}
function draftFromCurrent(p,stage,blob){return {id:p.id,stage,blob:blob||null,updatedAt:new Date().toISOString(),price:p.price,caption:$('caption').value,headline:$('headline').value,idea:$('aiDetail').value,theme,showPrice:$('price').checked,logoOverlay:$('logoOverlay').checked};}
function draftStatus(){
 if(!current){$('draftStatus').textContent='';$('restoreDraft').hidden=$('deleteDraft').hidden=true;return;}
 const d=drafts.get(current.id), state=stateFor(current.id);
 $('draftStatus').textContent=labels[state]+(d?.updatedAt?' · '+new Date(d.updatedAt).toLocaleDateString('es-EC'):'')+(d?.price&&d.price!==current.price?' · precio cambiado, revisa el flyer':'');
 $('restoreDraft').hidden=!d?.blob;$('deleteDraft').hidden=!d;
}
function refreshProgress(){
 const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,0]));for(const p of products)counts[stateFor(p.id)]++;
 const box=$('progressCounts');box.replaceChildren();for(const k of Object.keys(labels)){const tile=document.createElement('div');tile.className='progress-tile';const n=document.createElement('strong');n.textContent=counts[k];const label=document.createElement('small');label.textContent=labels[k];tile.append(n,label);box.append(tile);}
 const list=$('progressList');list.replaceChildren();for(const p of products){const item=document.createElement('div');item.className='row';const a=document.createElement('span');a.className='grow';a.textContent=p.title;const b=document.createElement('button');b.textContent=labels[stateFor(p.id)]+' ↗';b.onclick=()=>{$('filterState').value='all';$('search').value='';populate(p.id);window.scrollTo({top:0,behavior:'smooth'});};item.append(a,b);list.append(item);}
 for(const o of $('product').options){const p=products.find(x=>x.id===o.value);if(p)o.textContent=labels[stateFor(p.id)]+' · '+p.title+' · '+p.price;}
 draftStatus();controls();
}
function restore(d){
 if(!current||!d||d.id!==current.id||!d.blob)return;
 clearCustom();custom=URL.createObjectURL(d.blob);customPrice=d.price;if(d.caption)$('caption').value=d.caption;if(d.headline)$('headline').value=d.headline;if(d.idea!=null)$('aiDetail').value=d.idea;if(themes[d.theme])theme=d.theme;
 $('price').checked=d.showPrice!==false;$('logoOverlay').checked=d.logoOverlay!==false;
 document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.theme===theme)));render();draftStatus();
}
$('restoreDraft').onclick=()=>{if(current)restore(drafts.get(current.id));};
$('deleteDraft').onclick=async()=>{if(!current||!confirm('¿Borrar el borrador de este navegador? No afecta a publicaciones ni aprobaciones.'))return;const id=current.id;try{await draftTxn('readwrite',s=>s.delete(id));drafts.delete(id);if(current?.id===id){clearCustom();render();}refreshProgress();}catch(e){$('aiState').textContent='No se pudo borrar: '+e.message;}};
function choose(){
 const next=products.find(p=>p.id===$('product').value)||null;
 if(next&&current?.id===next.id)return;
 clearCustom();clearRealPhoto();current=next;$('importState').textContent='';$('photo').replaceChildren();$('aiDetail').value='';$('headline').value='Tecnología premium';$('logoOverlay').checked=true;$('price').checked=true;
 if(current){const urls=[...new Set([current.image_link,...(current.additional_image_link||'').split(',')].filter(u=>u.startsWith('https://')))];$('photo').replaceChildren(...urls.map((u,i)=>new Option('Foto '+(i+1),u)));
 $('caption').value=(current.title+'\n'+($('price').checked?'Precio al publicar: '+current.price+'\n':'')+'Ver ficha, fotos y disponibilidad: '+shareURL()+'\n\n'+(current.description||'').replace(/\s+/g,' ').slice(0,240)+'\n#JIMPORT #TecnologíaPremium #Ecuador').slice(0,2200);
 const d=drafts.get(current.id);if(d?.blob){updateShare();restore(d);return;}if(d?.idea)$('aiDetail').value=d.idea;
 }else $('caption').value='';updateShare();draftStatus();render();
}
function populate(preferred){const prev=typeof preferred==='string'?preferred:$('product').value;const filter=$('filterState').value;const list=products.filter(p=>(filter==='all'||stateFor(p.id)===filter)&&norm(p.title+' '+p.brand+' '+p.product_type).includes(norm($('search').value)));$('product').replaceChildren(...list.map(p=>new Option(labels[stateFor(p.id)]+' · '+p.title+' · '+p.price,p.id)));if(list.some(p=>p.id===prev))$('product').value=prev;choose();}
const jpeg=()=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo exportar la imagen.')),'image/jpeg',.94));
async function history(){const {data,error}=await db.from('jimport_social_queue').select('product_id,approved_at,approved_image_path,approved_price,facebook_status,instagram_status,last_error').order('approved_at',{ascending:false,nullsFirst:false}).limit(500);const box=$('history');box.replaceChildren();if(error){box.textContent='No se pudo consultar la cola: '+error.message;return;}queueRows=new Map((data||[]).map(x=>[x.product_id,x]));refreshProgress();let visible=0;for(const r of data||[]){if(!r.approved_at&&r.facebook_status==='pending'&&r.instagram_status==='pending')continue;visible++;const p=products.find(p=>p.id===r.product_id),e=document.createElement('div');e.className='row';if(r.approved_image_path){const photo=document.createElement('img');photo.className='thumb';photo.alt='Flyer guardado';photo.src=db.storage.from('jimport-social').getPublicUrl(r.approved_image_path).data.publicUrl;e.append(photo);}const info=document.createElement('div');info.className='grow';const name=document.createElement('strong');name.textContent=p?.title||r.product_id;const detail=document.createElement('small');let isPending=r.facebook_status==='pending'&&r.instagram_status==='pending';detail.textContent=isPending?(!p?'Sin disponibilidad: no saldrá':p.price!==r.approved_price?'Precio cambiado: requiere aprobar de nuevo':'Aprobado · pendiente de horario'):'Facebook: '+r.facebook_status+' · Instagram: '+r.instagram_status;info.append(name,detail);if(r.last_error){const er=document.createElement('small');er.textContent=r.last_error;info.append(er);}e.append(info);if(isPending){const b=document.createElement('button');b.textContent='Retirar aprobación';b.onclick=async()=>{b.disabled=true;const {error}=await db.rpc('jimport_studio_revoke',{p_id:r.product_id});if(error){$status.textContent=error.message;b.disabled=false;}else{await history();}};e.append(b);}box.append(e);}if(!visible)box.textContent='No hay productos aprobados todavía.';}
$('search').oninput=()=>populate();$('filterState').onchange=()=>populate();$('product').onchange=choose;$('photo').onchange=()=>{clearCustom();clearRealPhoto();render();};$('headline').oninput=()=>{clearCustom();render();};$('price').onchange=()=>{if(!current)return;const cap=$('caption');cap.value=cap.value.replace(/^Precio al publicar: .*\n?/m,'');if($('price').checked)cap.value=(cap.value+'\nPrecio al publicar: '+current.price).slice(0,2200);clearCustom();render();};$('reset').onclick=()=>{clearCustom();render();};document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));clearCustom();render();});
$('realPhoto').onchange=()=>{const f=$('realPhoto').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una fotografía JPG, PNG o WebP de hasta 20 MB.';return;}if(realPhoto)URL.revokeObjectURL(realPhoto);realPhoto=URL.createObjectURL(f);clearCustom();render();};
async function persistDraftEdits(){const p=current,d=p&&drafts.get(p.id);if(!p||!d?.blob||!custom)return;try{const updated=draftFromCurrent(p,'generated',d.blob);updated.price=d.price;await saveDraft(updated);}catch(e){$('aiState').textContent='No se pudieron guardar los cambios del borrador: '+e.message;}}
$('logoOverlay').onchange=()=>{render();persistDraftEdits();};
$('caption').onchange=persistDraftEdits;
async function importFlyer(f,p=current){
 if(!f||!p||current?.id!==p.id||busy)return false;
 if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$('importState').textContent='Elige una imagen JPG, PNG o WebP de hasta 20 MB.';return false;}
 const local=URL.createObjectURL(f);try{await img(local);}catch{URL.revokeObjectURL(local);$('importState').textContent='La imagen no se pudo abrir.';return false;}
 if(current?.id!==p.id||busy){URL.revokeObjectURL(local);return false;}
 if(custom)URL.revokeObjectURL(custom);custom=local;customPrice=p.price;const record=draftFromCurrent(p,'generated',f);await render();
 try{await saveDraft(record);$('importState').textContent='Flyer importado y guardado. Revisa la imagen, el logo y el precio. No se ha publicado.';}catch(e){$('importState').textContent='Flyer cargado, pero no se pudo guardar el borrador local: '+e.message;}
 return true;
}
$('upload').onchange=async()=>{const f=$('upload').files[0];await importFlyer(f);$('upload').value='';};
$('chooseFlyer').onclick=()=>$('upload').click();
$('pasteFlyer').onclick=async()=>{const p=current;if(!p||busy)return;try{if(!navigator.clipboard?.read)throw Error('Sin acceso');const items=await navigator.clipboard.read();for(const item of items){const type=['image/png','image/jpeg','image/webp'].find(t=>item.types.includes(t));if(type){await importFlyer(await item.getType(type),p);return;}}
 $('importState').textContent='No hay una imagen en el portapapeles. Copia la imagen (no el enlace) en ChatGPT.';
 }catch{$('importState').textContent='El navegador no permitió leer imágenes. Usa Ctrl+V o descarga el flyer en ChatGPT y pulsa Elegir imagen.';$('importZone').focus();}};
document.addEventListener('paste',e=>{if(!current||busy)return;const f=Array.from(e.clipboardData?.items||[]).find(i=>i.kind==='file'&&i.type.startsWith('image/'))?.getAsFile()||Array.from(e.clipboardData?.files||[]).find(i=>i.type.startsWith('image/'));if(f){e.preventDefault();importFlyer(f);}});
const zone=$('importZone');zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('dragging');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragging'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('dragging');const f=Array.from(e.dataTransfer?.files||[]).find(i=>i.type.startsWith('image/'));if(f)importFlyer(f);});
const art={editorial:'campaña editorial de tecnología de lujo: fondo claro mineral o gris titanio, sombras suaves, mucho espacio negativo y fotografía de producto de estudio de alta gama',neon:'campaña cinematográfica de tecnología: grafito profundo, iluminación lateral controlada, reflejos azul petróleo y un único acento de color; sin neones excesivos',lux:'campaña de lujo contemporáneo: negro carbón, piedra natural o metal champán, luz direccional elegante y composición de revista premium'};
function cleanDescription(s){return String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim().slice(0,1800);}
function makePrompt(){if(!current)return '';const p=current;return [
 'Actúa como director de arte sénior, fotógrafo de producto y diseñador editorial de una agencia creativa internacional. Genera UNA IMAGEN publicitaria final para JIMPORT Ecuador, lista para publicar en Instagram y Facebook. Formato vertical 4:5 (1080 × 1350 o equivalente de máxima resolución). La fotografía real adjunta es referencia obligatoria del producto; si adjunto una hoja con el logo, úsala solo como referencia de identidad. No reproduzcas la hoja.',
 'BRIEF DEL PRODUCTO — Nombre exacto: '+p.title+'. Marca: '+(p.brand||'según el producto')+'. Descripción real de catálogo: '+(cleanDescription(p.description)||'No se suministran especificaciones adicionales.')+' Precio: '+($('price').checked?'$'+p.price.replace(' USD',''):'no mostrar precio')+'.',
 'DIRECCIÓN ARTÍSTICA — '+art[theme]+'. '+($('aiDetail').value.trim()?'Preferencia del cliente: '+$('aiDetail').value.trim():'Elige una escena visual acorde con la utilidad del producto, no un fondo genérico.')+' Fotografía comercial hiperrealista, perspectiva natural, iluminación sofisticada, materiales creíbles, detalle nítido, sombras de contacto y acabado de campaña de marca de tecnología de alta gama.',
 'COMPOSICIÓN — Producto protagonista, amplio y reconocible, ocupando aproximadamente 55–65 % de la pieza; conserva fielmente su diseño, conectores, materiales, logotipos y proporciones. Una sola escena coherente, retícula editorial, márgenes seguros del 6%, jerarquía tipográfica clara, contraste y equilibrio ópticos. No uses recuadros blancos pegados, plantillas infantiles, degradados estridentes, iconos decorativos, sellos, botones falsos ni texto pequeño.',
 'TEXTO DE VENTA — Redacta un titular breve (3–6 palabras) específico para este producto y una descripción comercial de una línea (máximo 12 palabras) explicando su utilidad real. Si los datos lo permiten, añade hasta dos características verificables en texto discreto. Usa el nombre exacto del modelo, no repitas la marca innecesariamente. '+($('headline').value.trim()&&$('headline').value.trim()!=='Tecnología premium'?'Frase solicitada: '+$('headline').value.trim()+'. ':'Evita frases genéricas como tecnología premium si no aportan valor. ')+($('price').checked?'Incluye exactamente $'+p.price.replace(' USD','')+' en una jerarquía elegante, no como etiqueta de descuento.':'No muestres precios.')+' Incluye discretamente jimport-web.vercel.app. Español natural y correcto.',
 'IDENTIDAD JIMPORT — NO recrees ni dibujes el logo original. Reserva en la esquina superior izquierda una zona lisa, clara y sin objetos de aproximadamente 35% del ancho × 12% del alto (con margen 5%). JIMPORT Studio aplicará el archivo original, sin alteraciones, al importar el flyer. No escribas JIMPORT encima de esa zona.',
 'CONTROL DE CALIDAD — No inventes especificaciones, resolución, compatibilidad, velocidad, descuentos, disponibilidad, garantías, accesorios o certificaciones. No inventes enlaces ni códigos QR. Si un dato no está confirmado, omítelo. Revisa ortografía, texto, precio, modelo, encuadre y espacio del logo. El producto debe ser idéntico al de la foto. Devuelve únicamente el flyer final, no un boceto ni explicaciones.'
 ].join('\n\n');}
function syncPrompt(){$('promptText').value=makePrompt();}
$('aiDetail').oninput=syncPrompt;
function saveFile(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}
function refName(){return 'JIMPORT-referencia-'+(current?.title||'producto').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)+'.png';}
function png(c){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('No se pudo preparar la imagen')),'image/png'));}
function photoName(){return 'JIMPORT-foto-'+(current?.title||'producto').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)+'.png';}
async function prepareReference(renderId){
 const p=current, refId=++referenceSeq;referenceBlob=null;photoBlob=null;controls();if(!p)return;
 try{
 const photo=await productPhoto(realPhoto||$('photo').value);if(renderId!==seq||refId!==referenceSeq)return;
 const sc=Math.min(1,2400/Math.max(photo.naturalWidth,photo.naturalHeight)), c=document.createElement('canvas');c.width=Math.max(1,Math.round(photo.naturalWidth*sc));c.height=Math.max(1,Math.round(photo.naturalHeight*sc));c.getContext('2d').drawImage(photo,0,0,c.width,c.height);
 const original=await png(c);if(renderId!==seq||refId!==referenceSeq)return;photoBlob=original;controls();
 if(logo){const sheet=document.createElement('canvas');sheet.width=1600;sheet.height=1600;const x=sheet.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1600,1600);
 const draw=(i,x0,y0,w,h)=>{const k=Math.min(w/i.naturalWidth,h/i.naturalHeight);x.drawImage(i,x0+(w-i.naturalWidth*k)/2,y0+(h-i.naturalHeight*k)/2,i.naturalWidth*k,i.naturalHeight*k);};
 const label=(v,X,Y)=>{x.fillStyle='#17232e';x.font='26px Arial';x.fillText(v,X,Y);};label('FOTO REAL DEL PRODUCTO',50,50);draw(photo,50,75,1500,1110);label('LOGO ORIGINAL · referencia de identidad',50,1260);draw(logo,50,1285,1500,260);
 const both=await png(sheet);if(renderId!==seq||refId!==referenceSeq)return;referenceBlob=both;controls();}
 if(!custom)$('aiState').textContent='Foto y prompt listos. Copia cada uno con su botón.';
 }catch(e){if(renderId===seq)$('aiState').textContent='No se pudo preparar la foto: '+e.message;}
}
async function copyPrompt(){syncPrompt();if(!current)return false;try{await navigator.clipboard.writeText($('promptText').value);return true;}catch{$('promptText').closest('details').open=true;$('promptText').focus();$('promptText').select();try{return document.execCommand('copy');}catch{return false;}}}
async function registerRequested(p){if(!p||drafts.get(p.id)?.blob)return;try{await saveDraft(draftFromCurrent(p,'requested',null));}catch(e){$('aiState').textContent+=' No se pudo registrar: '+e.message;}}
$('prompt').onclick=async()=>{const p=current;if(!p)return;const ok=await copyPrompt();$('aiState').textContent=ok?'Prompt profesional copiado. Pégalo en ChatGPT después de la foto.':'Selecciona y copia el texto manualmente.';if(ok&&current?.id===p.id)await registerRequested(p);};
async function copyImage(blob,name){if(!blob)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);$('aiState').textContent='Imagen copiada. Pégala ahora en ChatGPT antes de copiar el prompt.';}catch{saveFile(blob,name);$('aiState').textContent='El navegador no permitió copiar imágenes; descargué el PNG para adjuntarlo.';}}
$('copyPhoto').onclick=()=>copyImage(photoBlob,photoName());
$('downloadPhoto').onclick=()=>{if(photoBlob){saveFile(photoBlob,photoName());$('aiState').textContent='Foto real descargada. Adjunta el PNG en ChatGPT.';}};
$('reference').onclick=()=>{if(referenceBlob){saveFile(referenceBlob,refName());$('aiState').textContent='Foto y logo descargados. Adjunta el PNG en ChatGPT.';}};
$('copyReference').onclick=()=>copyImage(referenceBlob,refName());
$('openChatGPT').onclick=()=>{if(!current)return;window.open('https://chatgpt.com/','_blank','noopener,noreferrer');$('aiState').textContent='ChatGPT abierto: pega la foto, luego copia y pega el prompt. Vuelve aquí con el resultado.';};
$('prepareAll').onclick=async()=>{const p=current,blob=photoBlob,name=photoName();if(!p||!blob)return;const copying=copyPrompt();saveFile(blob,name);window.open('https://chatgpt.com/','_blank','noopener,noreferrer');const ok=await copying;$('aiState').textContent=ok?'Foto descargada y prompt copiado. Adjunta la foto en ChatGPT y pega el prompt.':'Foto descargada. Vuelve a copiar el prompt si el navegador no permitió copiarlo.';if(ok&&current?.id===p.id)await registerRequested(p);};
$('download').onclick=async()=>{try{const url=URL.createObjectURL(await jpeg()),a=document.createElement('a');a.href=url;a.download='JIMPORT-flyer.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$status.textContent=e.message;}};
$('approve').onclick=async()=>{if(!ready||busy||!current)return;const p=current;if(custom&&customPrice&&customPrice!==p.price){$status.textContent='El precio del flyer guardado cambió. Genera o carga una imagen actualizada antes de aprobar.';return;}let caption=$('caption').value.trim();const link=shareURL();if(!caption.includes(link)&&!caption.includes(p.link))caption=(caption+'\nVer producto: '+link).trim();if(!caption||caption.length>2200){$status.textContent='Escribe el texto de publicación (máximo 2200 caracteres).';return;}$('caption').value=caption;if(!confirm('¿Aprobar este diseño y texto para Facebook e Instagram? Se podrá publicar automáticamente.'))return;busy=true;controls();try{const blob=await jpeg();if(blob.size>8_388_608)throw Error('Imagen demasiado grande');const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join(''),path='approved/'+p.id+'/'+crypto.randomUUID()+'.jpg';const {error:up}=await db.storage.from('jimport-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up)throw up;const {error}=await db.rpc('jimport_studio_approve',{p_id:p.id,p_path:path,p_hash:hash,p_price:p.price,p_caption:caption});if(error)throw error;$status.textContent='Aprobado: '+p.title+'. No hace falta abrir Make.';await history();}catch(e){$status.textContent='No se aprobó: '+e.message;}finally{busy=false;controls();}};
async function aiAuth(){const {data}=await db.auth.getSession();if(!data.session?.access_token)throw Error('Inicia sesión en el administrador.');return {Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'};}
$('refresh').onclick=history;
try{const {data,error}=await db.rpc('jimport_is_admin');if(error||!data)throw Error('Entra al administrador con tu cuenta.');$('studio').hidden=false;const r=await fetch('/api/meta-catalog.csv',{cache:'no-store'});if(!r.ok)throw Error('El catálogo aún no está disponible.');try{logo=await img(location.origin+'/assets/logo-jimport.png');}catch{$('aiState').textContent='No se pudo cargar tu logo original; recarga la página.';}await loadDrafts();products=parseCSV(await r.text()).filter(p=>p.availability==='in stock'&&p.id&&p.image_link.startsWith('https://')&&/^[0-9]+[.][0-9]{2} USD$/.test(p.price));await history();populate();refreshProgress();$status.textContent=products.length+' productos disponibles · solo se publican los que apruebes.';}catch(e){$status.textContent=e.message;$('login').hidden=false;}
})();
