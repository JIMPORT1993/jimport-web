(async()=>{
'use strict';
const $=id=>document.getElementById(id), $status=$('status'), cfg=window.JIMPORT_CONFIG;
if(!cfg||!window.supabase){$status.textContent='No se cargó la configuración del sitio.';return;}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let products=[], current=null, theme='editorial', custom=null, seq=0, ready=false, busy=false, realPhoto=null, logo=null, referenceBlob=null, photoBlob=null, referenceSeq=0, drafts=new Map(), queueRows=new Map(), customPrice=null;
const DEFAULT_IDEA='Genera un flyer publicitario único con la información del producto y el logo original de JIMPORT, por favor. Que sea profesional y que sirva para atraer a nuevos clientes en mis páginas o redes sociales. Usa siempre el logo original.';
const themes={editorial:{bg:'#ffffff',ink:'#101820',muted:'#59636b',accent:'#156a82',line:'#d8e0e4'},neon:{bg:'#17232e',ink:'#ffffff',muted:'#b9ccd7',accent:'#8de2df',line:'#45606e'},lux:{bg:'#efe8df',ink:'#292722',muted:'#67615b',accent:'#7d5e37',line:'#c8b9a6'}};
function parseCSV(text){let all=[],row=[],s='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(Boolean))all.push(row);row=[];s='';}else s+=c;}if(s||row.length){row.push(s);all.push(row);}const h=all.shift()||[];if(h[0])h[0]=h[0].replace(/^\uFEFF/,'');return all.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function controls(){ $('copyLogo').disabled=!logo||busy; if($('campaignPack'))$('campaignPack').disabled=!current||busy; if($('saveCreative'))$('saveCreative').disabled=!ready||busy; $('approve').disabled=!ready||busy||!$('noPriceConfirm')?.checked||(current&&['published','review'].includes(stateFor(current.id))); $('download').disabled=!ready||busy; $('reference').disabled=!referenceBlob||busy; $('copyReference').disabled=!referenceBlob||busy; $('openChatGPT').disabled=!current||busy; $('prepareAll').disabled=!photoBlob||busy; $('prompt').disabled=!current||busy; $('copyPhoto').disabled=!photoBlob||busy; $('downloadPhoto').disabled=!photoBlob||busy; $('pasteFlyer').disabled=!current||busy; $('chooseFlyer').disabled=!current||busy; }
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
  line('DESCUBRE MÁS EN NUESTRO CATÁLOGO',64,1224,950,42,t.ink,650);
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
function draftFromCurrent(p,stage,blob){return {id:p.id,stage,blob:blob||null,updatedAt:new Date().toISOString(),price:p.price,caption:$('caption').value,headline:$('headline').value,idea:$('aiDetail').value,theme,showPrice:false,logoOverlay:$('logoOverlay').checked};}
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
 clearCustom();custom=URL.createObjectURL(d.blob);customPrice=d.price;if(d.caption)$('caption').value=d.caption;if(d.headline)$('headline').value=d.headline;if(d.idea!=null)$('aiDetail').value=d.idea.trim()?d.idea:DEFAULT_IDEA;if(themes[d.theme])theme=d.theme;syncPrompt();
 $('logoOverlay').checked=d.logoOverlay===true;
 document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.theme===theme)));render();draftStatus();
}
$('restoreDraft').onclick=()=>{if(current)restore(drafts.get(current.id));};
$('deleteDraft').onclick=async()=>{if(!current||!confirm('¿Borrar el borrador de este navegador? No afecta a publicaciones ni aprobaciones.'))return;const id=current.id;try{await draftTxn('readwrite',s=>s.delete(id));drafts.delete(id);if(current?.id===id){clearCustom();render();}refreshProgress();}catch(e){$('aiState').textContent='No se pudo borrar: '+e.message;}};
function choose(){
 const next=products.find(p=>p.id===$('product').value)||null;
 if(next&&current?.id===next.id)return;
 clearCustom();clearRealPhoto();current=next;if($('calendarProduct')&&next)$('calendarProduct').value=next.id;if($('videoProduct')&&next){$('videoProduct').value=next.id;if(!$('videoTitle').dataset.edited)$('videoTitle').value='Conoce '+next.title;} $('importState').textContent='';if($('noPriceConfirm'))$('noPriceConfirm').checked=false;$('photo').replaceChildren();$('aiDetail').value=DEFAULT_IDEA;$('headline').value='Tecnología premium';$('logoOverlay').checked=false;
 if(current){const urls=[...new Set([current.image_link,...(current.additional_image_link||'').split(',')].filter(u=>u.startsWith('https://')))];$('photo').replaceChildren(...urls.map((u,i)=>new Option('Foto '+(i+1),u)));
 $('caption').value=(current.title+'\nVer ficha, fotos y disponibilidad: '+shareURL()+'\n\n'+(current.description||'').replace(/\s+/g,' ').slice(0,240)+'\n#JIMPORT #TecnologíaPremium #Ecuador').slice(0,2200);
 const d=drafts.get(current.id);if(d?.blob){updateShare();restore(d);return;}if(d?.idea)$('aiDetail').value=d.idea;
 }else $('caption').value='';updateShare();draftStatus();render();
}
function populate(preferred){const prev=typeof preferred==='string'?preferred:$('product').value;const filter=$('filterState').value;const list=products.filter(p=>(filter==='all'||stateFor(p.id)===filter)&&norm(p.title+' '+p.brand+' '+p.product_type).includes(norm($('search').value)));$('product').replaceChildren(...list.map(p=>new Option(labels[stateFor(p.id)]+' · '+p.title+' · '+p.price,p.id)));if(list.some(p=>p.id===prev))$('product').value=prev;choose();}
const jpeg=()=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo exportar la imagen.')),'image/jpeg',.94));
async function history(){const {data,error}=await db.from('jimport_social_queue').select('product_id,approved_at,approved_image_path,approved_price,facebook_status,instagram_status,last_error').order('approved_at',{ascending:false,nullsFirst:false}).limit(500);const box=$('history');box.replaceChildren();if(error){box.textContent='No se pudo consultar la cola: '+error.message;return;}queueRows=new Map((data||[]).map(x=>[x.product_id,x]));refreshProgress();let visible=0;for(const r of data||[]){if(!r.approved_at&&r.facebook_status==='pending'&&r.instagram_status==='pending')continue;visible++;const p=products.find(p=>p.id===r.product_id),e=document.createElement('div');e.className='row';if(r.approved_image_path){const photo=document.createElement('img');photo.className='thumb';photo.alt='Flyer guardado';photo.src=db.storage.from('jimport-social').getPublicUrl(r.approved_image_path).data.publicUrl;e.append(photo);}const info=document.createElement('div');info.className='grow';const name=document.createElement('strong');name.textContent=p?.title||r.product_id;const detail=document.createElement('small');let isPending=r.facebook_status==='pending'&&r.instagram_status==='pending';detail.textContent=isPending?(!p?'Sin disponibilidad: no saldrá':p.price!==r.approved_price?'Precio cambiado: requiere aprobar de nuevo':'Aprobado · pendiente de horario'):'Facebook: '+r.facebook_status+' · Instagram: '+r.instagram_status;info.append(name,detail);if(r.last_error){const er=document.createElement('small');er.textContent=r.last_error;info.append(er);}e.append(info);if(isPending){const b=document.createElement('button');b.textContent='Retirar aprobación';b.onclick=async()=>{b.disabled=true;const {error}=await db.rpc('jimport_studio_revoke',{p_id:r.product_id});if(error){$status.textContent=error.message;b.disabled=false;}else{await history();}};e.append(b);}box.append(e);}if(!visible)box.textContent='No hay productos aprobados todavía.';}
$('search').oninput=()=>populate();$('filterState').onchange=()=>populate();$('product').onchange=choose;$('photo').onchange=()=>{clearCustom();clearRealPhoto();render();};$('headline').oninput=()=>{clearCustom();render();};$('reset').onclick=()=>{clearCustom();render();};document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));clearCustom();render();});
$('realPhoto').onchange=()=>{const f=$('realPhoto').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una fotografía JPG, PNG o WebP de hasta 20 MB.';return;}if(realPhoto)URL.revokeObjectURL(realPhoto);realPhoto=URL.createObjectURL(f);clearCustom();render();};
async function persistDraftEdits(){const p=current,d=p&&drafts.get(p.id);if(!p||!d?.blob||!custom)return;try{const updated=draftFromCurrent(p,'generated',d.blob);updated.price=d.price;await saveDraft(updated);}catch(e){$('aiState').textContent='No se pudieron guardar los cambios del borrador: '+e.message;}}
$('logoOverlay').onchange=()=>{render();persistDraftEdits();};
$('caption').onchange=persistDraftEdits;
async function importFlyer(f,p=current){
 if(!f||!p||current?.id!==p.id||busy)return false;
 if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$('importState').textContent='Elige una imagen JPG, PNG o WebP de hasta 20 MB.';return false;}
 const local=URL.createObjectURL(f);try{await img(local);}catch{URL.revokeObjectURL(local);$('importState').textContent='La imagen no se pudo abrir.';return false;}
 if(current?.id!==p.id||busy){URL.revokeObjectURL(local);return false;}
 if(custom)URL.revokeObjectURL(custom);custom=local;customPrice=p.price;if($('noPriceConfirm'))$('noPriceConfirm').checked=false;const record=draftFromCurrent(p,'generated',f);await render();
 try{await saveDraft(record);$('importState').textContent='Flyer importado y guardado. Revisa que el diseño conserve el producto y NO muestre precios. No se ha publicado.';}catch(e){$('importState').textContent='Flyer cargado, pero no se pudo guardar el borrador local: '+e.message;}
 return true;
}
$('upload').onchange=async()=>{const f=$('upload').files[0];await importFlyer(f);$('upload').value='';};
$('chooseFlyer').onclick=()=>$('upload').click();
$('pasteFlyer').onclick=async()=>{const p=current;if(!p||busy)return;try{if(!navigator.clipboard?.read)throw Error('Sin acceso');const items=await navigator.clipboard.read();for(const item of items){const type=['image/png','image/jpeg','image/webp'].find(t=>item.types.includes(t));if(type){await importFlyer(await item.getType(type),p);return;}}
 $('importState').textContent='No hay una imagen en el portapapeles. Copia la imagen (no el enlace) en ChatGPT.';
 }catch{$('importState').textContent='El navegador no permitió leer imágenes. Usa Ctrl+V o descarga el flyer en ChatGPT y pulsa Elegir imagen.';$('importZone').focus();}};
document.addEventListener('paste',e=>{if(!current||busy)return;const f=Array.from(e.clipboardData?.items||[]).find(i=>i.kind==='file'&&i.type.startsWith('image/'))?.getAsFile()||Array.from(e.clipboardData?.files||[]).find(i=>i.type.startsWith('image/'));if(f){e.preventDefault();importFlyer(f);}});
const zone=$('importZone');zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('dragging');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragging'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('dragging');const f=Array.from(e.dataTransfer?.files||[]).find(i=>i.type.startsWith('image/'));if(f)importFlyer(f);});
function cleanDescription(s){return String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/#{1,6}\s*/g,' ').replace(/Sobre este artículo|Ver los detalles del producto|Ver más/gi,' ').replace(/\s+/g,' ').trim().slice(0,2200);}
function makePrompt(){if(!current)return '';const p=current;const ratio=$('aiFormat')?.value||'4:5';const variants=$('aiVariants')?.value||'1';const campaign=$('campaignType')?.selectedOptions?.[0]?.textContent||'Publicidad permanente';return [
 'Actúa como director de arte sénior y diseñador publicitario profesional de JIMPORT Ecuador. Genera directamente contenido visual final, listo para redes sociales. No entregues un boceto ni una plantilla.',
 'Usa la fotografía real del producto y el archivo del logo ORIGINAL de JIMPORT adjuntos como referencias separadas. Incorpora el logo original de forma visible y elegante; no lo redibujes, deformes, sustituyas ni escribas el nombre como si fuera el logo. Conserva fielmente el producto, su forma, componentes, materiales, conectores, marca y proporciones.',
 'REGLA OBLIGATORIA: NO incluyas precios, símbolos monetarios, ofertas con valor, cuotas ni cifras de dinero en el flyer. No muestres el precio del catálogo. El precio se consulta en la ficha web.',
 'Crea un concepto visual único y de calidad publicitaria internacional. Decide libremente el escenario, composición, colores, iluminación, tipografía y jerarquía visual según el producto. Evita diseños infantiles, plantillas genéricas y elementos decorativos innecesarios.',
 'Formato solicitado: vertical u horizontal según relación '+ratio+'. Enfoque de campaña: '+campaign+'.',
 variants==='3'?'Entrega TRES alternativas visuales claramente diferentes, cada una como imagen independiente, no un collage ni una hoja de contacto.':'Entrega UN flyer final completo.',
 'Producto: '+p.title+'. Marca: '+(p.brand||'JIMPORT')+'. Información confirmada del catálogo: '+(cleanDescription(p.description)||'Usa únicamente los datos confirmados disponibles.')+'. Sitio web: jimport-web.vercel.app.',
 'Redacta un titular breve, una línea comercial útil y hasta dos características verificables. No inventes compatibilidades, descuentos, certificaciones, disponibilidad ni datos técnicos. Revisa la ortografía y deja márgenes seguros.',
 ($('aiDetail').value.trim()||DEFAULT_IDEA)
 ].filter(Boolean).join('\n\n');}
function syncPrompt(){$('promptText').value=makePrompt();}
$('aiDetail').oninput=syncPrompt;['aiVariants','aiFormat','campaignType'].forEach(id=>$(id)?.addEventListener('change',syncPrompt));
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
 if(!custom)$('aiState').textContent='Foto, logo y prompt listos. Pega cada uno por separado en ChatGPT.';
 }catch(e){if(renderId===seq)$('aiState').textContent='No se pudo preparar la foto: '+e.message;}
}
async function copyPrompt(){syncPrompt();if(!current)return false;try{await navigator.clipboard.writeText($('promptText').value);return true;}catch{$('promptText').closest('details').open=true;$('promptText').focus();$('promptText').select();try{return document.execCommand('copy');}catch{return false;}}}
async function registerRequested(p){if(!p||drafts.get(p.id)?.blob)return;try{await saveDraft(draftFromCurrent(p,'requested',null));}catch(e){$('aiState').textContent+=' No se pudo registrar: '+e.message;}}
$('prompt').onclick=async()=>{const p=current;if(!p)return;const ok=await copyPrompt();$('aiState').textContent=ok?'Prompt profesional copiado. Pégalo en ChatGPT después de la foto.':'Selecciona y copia el texto manualmente.';if(ok&&current?.id===p.id)await registerRequested(p);};
async function copyImage(blob,name){if(!blob)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);$('aiState').textContent='Imagen copiada. Pégala ahora en ChatGPT antes de copiar el prompt.';}catch{saveFile(blob,name);$('aiState').textContent='El navegador no permitió copiar imágenes; descargué el PNG para adjuntarlo.';}}
$('copyPhoto').onclick=()=>copyImage(photoBlob,photoName());
$('copyLogo').onclick=async()=>{if(!logo)return;try{const c=document.createElement('canvas');c.width=logo.naturalWidth;c.height=logo.naturalHeight;c.getContext('2d').drawImage(logo,0,0);await copyImage(await png(c),'JIMPORT-logo.png');}catch(e){$('aiState').textContent='No se pudo copiar el logo: '+e.message;}};

$('downloadPhoto').onclick=()=>{if(photoBlob){saveFile(photoBlob,photoName());$('aiState').textContent='Foto real descargada. Adjunta el PNG en ChatGPT.';}};
$('reference').onclick=()=>{if(referenceBlob){saveFile(referenceBlob,refName());$('aiState').textContent='Foto y logo descargados. Adjunta el PNG en ChatGPT.';}};
$('copyReference').onclick=()=>copyImage(referenceBlob,refName());
$('openChatGPT').onclick=()=>{if(!current)return;window.open('https://chatgpt.com/','_blank','noopener,noreferrer');$('aiState').textContent='ChatGPT abierto: pega la foto, el logo y el prompt. Vuelve aquí con el resultado.';};
$('prepareAll').onclick=async()=>{const p=current,blob=photoBlob;if(!p||!blob||!logo)return;const copying=copyPrompt();saveFile(blob,photoName());try{const c=document.createElement('canvas');c.width=logo.naturalWidth;c.height=logo.naturalHeight;c.getContext('2d').drawImage(logo,0,0);saveFile(await png(c),'JIMPORT-logo-original.png');}catch(e){$('aiState').textContent='La foto se descargó, pero no se pudo preparar el logo: '+e.message;return;}window.open('https://chatgpt.com/','_blank','noopener,noreferrer');const ok=await copying;$('aiState').textContent=ok?'Foto real y logo original descargados por separado; prompt copiado. Adjunta ambas imágenes en ChatGPT y pega el prompt.':'Foto y logo descargados. Abre el prompt y cópialo manualmente en ChatGPT.';if(ok&&current?.id===p.id)await registerRequested(p);};
$('download').onclick=async()=>{try{const url=URL.createObjectURL(await jpeg()),a=document.createElement('a');a.href=url;a.download='JIMPORT-flyer.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$status.textContent=e.message;}};
$('approve').onclick=async()=>{if(!ready||busy||!current)return;if(!$('noPriceConfirm')?.checked){$status.textContent='Antes de aprobar, confirma que el flyer no contiene precios ni símbolos monetarios.';return;}const p=current;if(custom&&customPrice&&customPrice!==p.price){$status.textContent='El precio del flyer guardado cambió. Genera o carga una imagen actualizada antes de aprobar.';return;}let caption=$('caption').value.trim();const link=shareURL();if(!caption.includes(link)&&!caption.includes(p.link))caption=(caption+'\nVer producto: '+link).trim();if(!caption||caption.length>2200){$status.textContent='Escribe el texto de publicación (máximo 2200 caracteres).';return;}$('caption').value=caption;if(!confirm('¿Aprobar este diseño y texto para Facebook e Instagram? Se podrá publicar automáticamente.'))return;busy=true;controls();try{const blob=await jpeg();if(blob.size>8_388_608)throw Error('Imagen demasiado grande');const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join(''),path='approved/'+p.id+'/'+crypto.randomUUID()+'.jpg';const {error:up}=await db.storage.from('jimport-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up)throw up;const {error}=await db.rpc('jimport_studio_approve',{p_id:p.id,p_path:path,p_hash:hash,p_price:p.price,p_caption:caption});if(error)throw error;$status.textContent='Aprobado: '+p.title+'. No hace falta abrir Make.';await history();}catch(e){$status.textContent='No se aprobó: '+e.message;}finally{busy=false;controls();}};
async function aiAuth(){const {data}=await db.auth.getSession();if(!data.session?.access_token)throw Error('Inicia sesión en el administrador.');return {Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'};}
$('refresh').onclick=history;

// JIMPORT Studio: upload personal MP4 videos and create a public product landing link.
let videoObjectUrl=null, videoBusy=false;
const VIDEO_BUCKET='jimport-studio-videos';
function videoProductById(id){return products.find(p=>p.id===id);}
function videoShareLink(id){return location.origin+'/api/social-video?id='+encodeURIComponent(id);}
function productDestination(id){return location.origin+'/?producto='+encodeURIComponent(id);}
function fillVideoProducts(){
 const select=$('videoProduct');if(!select)return;
 const previous=select.value||current?.id||'';
 select.replaceChildren();
 for(const p of products){
  const o=document.createElement('option');o.value=p.id;o.textContent=p.title;select.append(o);
 }
 if(products.some(p=>p.id===previous))select.value=previous;
 else if(products.length)select.value=products[0].id;
 const p=videoProductById(select.value);if(p&&!$('videoTitle').value.trim())$('videoTitle').value='Conoce '+p.title;
}
function videoControls(){
 const file=$('videoFile')?.files?.[0],hasProduct=!!videoProductById($('videoProduct')?.value);
 $('uploadVideo').disabled=videoBusy||!file||!hasProduct;
 $('videoChatGPT').disabled=videoBusy||!hasProduct;
}
function videoNotice(s){$('videoStatus').textContent=s;}
$('videoFile').addEventListener('change',()=>{
 const file=$('videoFile').files?.[0];
 if(videoObjectUrl){URL.revokeObjectURL(videoObjectUrl);videoObjectUrl=null;}
 $('videoPreview').hidden=true;
 if(!file){videoControls();return;}
 if(file.type!=='video/mp4'&&!/\.mp4$/i.test(file.name)){
  $('videoFile').value='';videoNotice('Formato no compatible. Exporta tu video en MP4.');videoControls();return;
 }
 if(file.size>40*1024*1024){
  $('videoFile').value='';videoNotice('El video supera 40 MB. Comprímelo o expórtalo en menor tamaño.');videoControls();return;
 }
 videoObjectUrl=URL.createObjectURL(file);$('videoPreview').src=videoObjectUrl;$('videoPreview').hidden=false;
 videoNotice('Video listo: '+(file.size/1024/1024).toFixed(1)+' MB. Revisa la vista previa antes de subirlo.');
 videoControls();
});
$('videoProduct').addEventListener('change',()=>{
 const p=videoProductById($('videoProduct').value);
 if(p&&!$('videoTitle').dataset.edited)$('videoTitle').value='Conoce '+p.title;
 videoControls();
});
$('videoTitle').addEventListener('input',()=>{$('videoTitle').dataset.edited='1';});
$('videoChatGPT').addEventListener('click',async()=>{
 const p=videoProductById($('videoProduct').value);if(!p)return;
 const prompt=[
 'Actúa como estratega de marketing digital y guionista de videos cortos para JIMPORT Ecuador.',
 'Prepara contenido para un video vertical de producto (Reels, TikTok y Facebook). Devuelve: 3 ganchos iniciales de máximo 7 palabras, un guion visual de 15–25 segundos por escenas, textos breves en pantalla, una descripción distinta para cada red, una llamada a la acción y hashtags relevantes. Tono profesional, comercial y natural. Evita exageraciones.',
 'Producto: '+p.title,
 'Marca: '+(p.brand||'JIMPORT'),
 'Información confirmada: '+(cleanDescription(p.description)||'No hay descripción adicional disponible.'),
 'Enlace directo al producto: '+productDestination(p.id),
 'No incluyas precios ni símbolos monetarios. No inventes especificaciones, compatibilidad, descuentos, autonomía ni características.'
 ].join('\n\n');
 try{await navigator.clipboard.writeText(prompt);window.open('https://chatgpt.com/','_blank','noopener,noreferrer');videoNotice('Prompt de guion y publicaciones copiado. Pégalo en ChatGPT; puedes adjuntar tu video para recibir recomendaciones.');}
 catch{videoNotice('No se pudo copiar automáticamente. Abre ChatGPT y copia el prompt desde el área de texto de la sección.');}
});
async function refreshStudioVideos(){
 const box=$('videoList');box.replaceChildren();
 try{
  const {data,error}=await db.from('jimport_studio_videos').select('id,product_id,title,caption,video_url,video_path,is_published,created_at').order('created_at',{ascending:false}).limit(60);
  if(error)throw error;
  if(!data?.length){const p=document.createElement('p');p.className='muted';p.textContent='Todavía no has subido videos.';box.append(p);return;}
  for(const v of data){
   const row=document.createElement('div');row.className='row';
   const info=document.createElement('div');info.className='grow';
   const title=document.createElement('strong');title.textContent=v.title;
   const product=document.createElement('small');product.textContent=(videoProductById(v.product_id)?.title||'Producto')+' · '+(v.is_published?'Visible públicamente':'Oculto')+' · '+new Date(v.created_at).toLocaleDateString('es-EC');
   info.append(title,product);
   const actions=document.createElement('div');actions.className='actions';
   const copy=document.createElement('button');copy.type='button';copy.textContent='Copiar enlace';copy.onclick=async()=>{const url=videoShareLink(v.id);try{await navigator.clipboard.writeText(url);videoNotice('Enlace copiado.');}catch{videoNotice(url);}};
   const toggle=document.createElement('button');toggle.type='button';toggle.textContent=v.is_published?'Ocultar':'Publicar';toggle.onclick=async()=>{
    toggle.disabled=true;try{const {error}=await db.from('jimport_studio_videos').update({is_published:!v.is_published,updated_at:new Date().toISOString()}).eq('id',v.id);if(error)throw error;videoNotice(v.is_published?'Video ocultado.':'Video publicado.');await refreshStudioVideos();}catch(e){videoNotice('No se pudo cambiar el estado: '+e.message);toggle.disabled=false;}
   };
   const del=document.createElement('button');del.type='button';del.textContent='Eliminar';del.onclick=async()=>{
    if(!confirm('¿Eliminar este video y su enlace público?'))return;del.disabled=true;
    try{const {error:storageError}=await db.storage.from(VIDEO_BUCKET).remove([v.video_path]);if(storageError)throw storageError;const {error}=await db.from('jimport_studio_videos').delete().eq('id',v.id);if(error)throw error;videoNotice('Video eliminado.');await refreshStudioVideos();}catch(e){videoNotice('No se pudo eliminar: '+e.message);del.disabled=false;}
   };
   actions.append(copy,toggle,del);row.append(info,actions);box.append(row);
  }
 }catch(e){const p=document.createElement('p');p.className='muted';p.textContent='No se pudo cargar el registro de videos. Ejecuta primero VIDEO_STUDIO_JIMPORT.sql en Supabase. Detalle: '+e.message;box.append(p);}
}
$('refreshVideos').addEventListener('click',refreshStudioVideos);
$('uploadVideo').addEventListener('click',async()=>{
 const file=$('videoFile').files?.[0],product=videoProductById($('videoProduct').value);
 if(!file||!product)return;
 if(file.size>40*1024*1024){videoNotice('El video supera el límite de 40 MB.');return;}
 if(file.type!=='video/mp4'&&!/\.mp4$/i.test(file.name)){videoNotice('Solo se admite MP4.');return;}
 videoBusy=true;videoControls();$('uploadVideo').textContent='Subiendo video…';
 let path='';
 try{
  const {data:admin,error:adminError}=await db.rpc('jimport_is_admin');
  if(adminError||!admin)throw Error('Tu sesión no tiene permisos de administrador.');
  path='videos/'+product.id+'/'+crypto.randomUUID()+'.mp4';
  const {error:uploadError}=await db.storage.from(VIDEO_BUCKET).upload(path,file,{contentType:'video/mp4',upsert:false});
  if(uploadError)throw uploadError;
  const url=db.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;
  const {data,error}=await db.from('jimport_studio_videos').insert({
   product_id:product.id,title:$('videoTitle').value.trim()||product.title,
   caption:$('videoCaption').value.trim(),video_path:path,video_url:url,is_published:true
  }).select('id').single();
  if(error){await db.storage.from(VIDEO_BUCKET).remove([path]);path='';throw error;}
  const share=videoShareLink(data.id);$('videoShareUrl').value=share;$('copyVideoLink').disabled=false;
  $('openVideoLink').href=share;$('openVideoLink').hidden=false;
  videoNotice('Video subido y publicado en su página de JIMPORT. El botón “Ver producto” llevará a '+product.title+'.');
  $('videoFile').value='';if(videoObjectUrl){URL.revokeObjectURL(videoObjectUrl);videoObjectUrl=null;}$('videoPreview').pause();$('videoPreview').removeAttribute('src');$('videoPreview').hidden=true;
  await refreshStudioVideos();
 }catch(e){videoNotice('No se pudo subir el video: '+e.message+'. Comprueba que ejecutaste VIDEO_STUDIO_JIMPORT.sql en Supabase.');}
 finally{videoBusy=false;$('uploadVideo').textContent='Subir video y crear enlace';videoControls();}
});
$('copyVideoLink').addEventListener('click',async()=>{
 const value=$('videoShareUrl').value;if(!value)return;
 try{await navigator.clipboard.writeText(value);videoNotice('Enlace copiado. Pégalo en Facebook o en el sticker de enlace de Instagram.');}
 catch{$('videoShareUrl').focus();$('videoShareUrl').select();videoNotice('Selecciona y copia el enlace.');}
});


// JIMPORT Studio 2.0: cloud creative library, editorial calendar, analytics and Meta connection.
const ASSET_BUCKET='jimport-studio-assets';
function fillCalendarProducts(){
 const s=$('calendarProduct');if(!s)return;const old=s.value||current?.id||'';
 s.replaceChildren(...products.map(p=>new Option(p.title,p.id)));
 if(products.some(p=>p.id===old))s.value=old;else if(products.length)s.value=products[0].id;
}
async function saveCreativeToCloud(){
 if(!current||!ready||busy)return;
 const button=$('saveCreative');button.disabled=true;button.textContent='Guardando…';
 let path='';
 try{
  const blob=await jpeg();if(blob.size>8*1024*1024)throw Error('El flyer supera 8 MB.');
  const id=crypto.randomUUID();path='flyers/'+current.id+'/'+id+'.jpg';
  const {error:up}=await db.storage.from(ASSET_BUCKET).upload(path,blob,{contentType:'image/jpeg',upsert:false});
  if(up)throw up;
  const {error}=await db.from('jimport_studio_assets').insert({
   product_id:current.id,asset_type:'flyer',title:current.title,storage_path:path,mime_type:'image/jpeg',
   width:1080,height:1350,caption:$('caption').value.trim()
  });
  if(error){await db.storage.from(ASSET_BUCKET).remove([path]);path='';throw error;}
  $('analyticsStatus').textContent='Flyer guardado en la biblioteca en la nube.';
  await loadStudioLibrary();await loadStudioAnalytics();
 }catch(e){$('analyticsStatus').textContent='No se pudo guardar el flyer: '+e.message+'. Ejecuta la migración JIMPORT_STUDIO_2.0.sql.';}
 finally{button.textContent='Guardar en biblioteca en la nube';controls();}
}
async function loadStudioLibrary(){
 const box=$('libraryList');if(!box)return;box.replaceChildren();
 try{
  const {data,error}=await db.from('jimport_studio_assets').select('id,product_id,asset_type,title,storage_path,created_at').order('created_at',{ascending:false}).limit(60);
  if(error)throw error;
  if(!data?.length){const p=document.createElement('p');p.className='muted';p.textContent='Todavía no hay flyers guardados en la biblioteca.';box.append(p);return;}
  for(const asset of data){
   const row=document.createElement('div');row.className='row';
   const {data:signed,error:signError}=await db.storage.from(ASSET_BUCKET).createSignedUrl(asset.storage_path,1800);
   if(!signError&&signed?.signedUrl){const image=document.createElement('img');image.className='asset-thumb';image.src=signed.signedUrl;image.alt='Flyer '+asset.title;row.append(image);}
   const info=document.createElement('div');info.className='grow';const title=document.createElement('strong');title.textContent=asset.title;
   const sub=document.createElement('small');sub.textContent=(videoProductById(asset.product_id)?.title||'Producto')+' · '+new Date(asset.created_at).toLocaleDateString('es-EC');
   info.append(title,sub);const actions=document.createElement('div');actions.className='actions';
   const open=document.createElement('button');open.textContent='Abrir';open.onclick=async()=>{const {data:s,error}=await db.storage.from(ASSET_BUCKET).createSignedUrl(asset.storage_path,1800);if(s?.signedUrl)window.open(s.signedUrl,'_blank','noopener,noreferrer');else $('analyticsStatus').textContent='No se pudo abrir el archivo.';};
   const del=document.createElement('button');del.textContent='Eliminar';del.onclick=async()=>{if(!confirm('¿Eliminar este flyer guardado? No afecta al catálogo ni a las publicaciones.'))return;del.disabled=true;try{const {error:removeError}=await db.storage.from(ASSET_BUCKET).remove([asset.storage_path]);if(removeError)throw removeError;const {error}=await db.from('jimport_studio_assets').delete().eq('id',asset.id);if(error)throw error;await loadStudioLibrary();await loadStudioAnalytics();}catch(e){$('analyticsStatus').textContent='No se pudo eliminar: '+e.message;del.disabled=false;}};
   actions.append(open,del);row.append(info,actions);box.append(row);
  }
 }catch(e){box.textContent='No se pudo cargar la biblioteca. Ejecuta JIMPORT_STUDIO_2.0.sql en Supabase. Detalle: '+e.message;}
}
async function saveCalendarItem(){
 const product=products.find(p=>p.id===$('calendarProduct').value);if(!product){$('calendarStatus').textContent='Selecciona un producto.';return;}
 const dateValue=$('calendarDate').value;let scheduled=null;
 if(dateValue){const dt=new Date(dateValue);if(Number.isNaN(dt.getTime())){$('calendarStatus').textContent='La fecha no es válida.';return;}scheduled=dt.toISOString();}
 const row={product_id:product.id,channel:$('calendarChannel').value,content_type:$('calendarType').value,
  title:product.title,caption:$('calendarCaption').value.trim(),scheduled_at:scheduled,status:scheduled?'planned':'draft'};
 const button=$('saveCalendar');button.disabled=true;
 try{const {error}=await db.from('jimport_studio_calendar').insert(row);if(error)throw error;$('calendarStatus').textContent=scheduled?'Añadido a la agenda. Recuerda aprobar y publicar por el flujo correspondiente.':'Borrador guardado en la agenda.';$('calendarCaption').value='';$('calendarDate').value='';await loadStudioCalendar();await loadStudioAnalytics();}
 catch(e){$('calendarStatus').textContent='No se pudo guardar: '+e.message+'. Ejecuta JIMPORT_STUDIO_2.0.sql.';}
 finally{button.disabled=false;}
}
async function loadStudioCalendar(){
 const box=$('calendarList');if(!box)return;box.replaceChildren();
 try{const {data,error}=await db.from('jimport_studio_calendar').select('id,product_id,channel,content_type,title,caption,scheduled_at,status,created_at').order('scheduled_at',{ascending:true,nullsFirst:false}).limit(60);if(error)throw error;
  if(!data?.length){const p=document.createElement('p');p.className='muted';p.textContent='No hay publicaciones planificadas todavía.';box.append(p);return;}
  for(const item of data){const row=document.createElement('div');row.className='row';const info=document.createElement('div');info.className='grow';const title=document.createElement('strong');title.textContent=item.title;const sub=document.createElement('small');sub.textContent=item.channel+' · '+item.content_type+' · '+(item.scheduled_at?new Date(item.scheduled_at).toLocaleString('es-EC'):'Sin fecha')+' · '+(item.status==='planned'?'Planificado':item.status==='published'?'Publicado':'Borrador');info.append(title,sub);if(item.caption){const cap=document.createElement('small');cap.textContent=item.caption.slice(0,120);info.append(cap);}const del=document.createElement('button');del.textContent='Eliminar';del.onclick=async()=>{if(!confirm('¿Eliminar este elemento del calendario?'))return;del.disabled=true;const {error}=await db.from('jimport_studio_calendar').delete().eq('id',item.id);if(error){$('calendarStatus').textContent=error.message;del.disabled=false;}else{await loadStudioCalendar();await loadStudioAnalytics();}};row.append(info,del);box.append(row);}
 }catch(e){box.textContent='No se pudo cargar el calendario. Ejecuta JIMPORT_STUDIO_2.0.sql. Detalle: '+e.message;}
}
async function loadStudioAnalytics(){
 const tiles=$('analyticsTiles'),list=$('videoAnalyticsList');if(!tiles||!list)return;
 tiles.replaceChildren();list.replaceChildren();
 try{
  const [summary,assets,calendar,videos,queue]=await Promise.all([
   db.rpc('jimport_studio_analytics_summary'),
   db.from('jimport_studio_assets').select('id',{count:'exact',head:true}),
   db.from('jimport_studio_calendar').select('id',{count:'exact',head:true}),
   db.from('jimport_studio_videos').select('id,product_id,title,is_published'),
   db.from('jimport_social_queue').select('product_id,facebook_status,instagram_status')
  ]);
  for(const result of [summary,assets,calendar,videos,queue])if(result.error)throw result.error;
  const statsRows=summary.data||[];
  const views=statsRows.reduce((n,x)=>n+Number(x.views||0),0);
  const clicks=statsRows.reduce((n,x)=>n+Number(x.product_clicks||0),0);
  const approved=(queue.data||[]).filter(x=>x.facebook_status==='published'&&x.instagram_status==='published').length;
  const metrics=[['Reproducciones iniciadas',views],['Clics a ficha',clicks],['Flyers en la nube',assets.count||0],['Elementos en calendario',calendar.count||0],['Videos guardados',(videos.data||[]).length],['Publicaciones confirmadas',approved]];
  for(const [label,value] of metrics){const tile=document.createElement('div');tile.className='progress-tile';const n=document.createElement('strong');n.className='metric';n.textContent=Number(value).toLocaleString('es-EC');const l=document.createElement('small');l.className='metric-label';l.textContent=label;tile.append(n,l);tiles.append(tile);}
  const byId=new Map(statsRows.map(x=>[x.video_id,{views:Number(x.views||0),clicks:Number(x.product_clicks||0)}]));
  const sorted=(videos.data||[]).map(v=>({...v,...(byId.get(v.id)||{views:0,clicks:0}),product:videoProductById(v.product_id)?.title||'Producto'}))
    .sort((a,b)=>(b.views+b.clicks)-(a.views+a.clicks)).slice(0,8);
  if(!sorted.length){const p=document.createElement('p');p.className='muted';p.textContent='Todavía no hay videos para medir. Cuando compartas una página de video, aquí aparecerán las reproducciones y clics registrados.';list.append(p);}
  for(const v of sorted){const row=document.createElement('div');row.className='row';const info=document.createElement('div');info.className='grow';const t=document.createElement('strong');t.textContent=v.title;const sub=document.createElement('small');sub.textContent=v.product+' · '+(v.is_published?'Público':'Oculto');info.append(t,sub);const count=document.createElement('span');count.className='badge';count.textContent=v.views+' vistas · '+v.clicks+' clics';row.append(info,count);list.append(row);}
  $('analyticsStatus').textContent='Datos reales de Supabase. Las métricas comienzan a acumularse después del despliegue y la migración.';
 }catch(e){const p=document.createElement('p');p.className='muted';p.textContent='No se pudieron consultar las analíticas. Ejecuta JIMPORT_STUDIO_2.0.sql. Detalle: '+e.message;list.append(p);$('analyticsStatus').textContent='';}
}
async function marketingApi(body){
 const headers=await aiAuth();const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify(body)});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'No se pudo consultar la conexión de redes.');
 return data;
}
function renderMetaSetup(setup){
 const box=$('metaConfigValues');if(!box)return;box.replaceChildren();
 const data=setup||{};
 const rows=[
  ['Dominio de la app · Meta > Configuración básica',data.appDomain||'No disponible'],
  ['URL de retorno OAuth · Meta > Inicio de sesión',data.redirectUri||'No disponible'],
  ['SOCIAL_ORIGIN · Vercel / Production',data.socialOrigin||'No configurado'],
  ['ID de aplicación',data.appId||'No configurado'],
  ['ID de página de Facebook',data.pageId||'No configurado']
 ];
 for(const [label,value] of rows){const item=document.createElement('div');item.className='meta-config-item';const title=document.createElement('strong');title.textContent=label;const code=document.createElement('code');code.textContent=value;item.append(title,code);box.append(item);}
 const appLink=$('metaBasicLink'),loginLink=$('metaLoginLink');if(appLink)appLink.href=data.appSettingsUrl||'https://developers.facebook.com/apps/';if(loginLink)loginLink.href=data.loginSettingsUrl||'https://developers.facebook.com/apps/';
 const missing=Array.isArray(data.missing)?data.missing:[];const mismatch=Boolean(data.socialOrigin&&data.socialOrigin!==location.origin);
 const status=$('metaConfigStatus');
 if(mismatch)status.textContent='ATENCIÓN: el dominio donde abriste JIMPORT ('+location.origin+') no coincide con SOCIAL_ORIGIN de Vercel ('+data.socialOrigin+'). Usa el dominio principal jimport-web.vercel.app y deja SOCIAL_ORIGIN exactamente igual.';
 else if(missing.length)status.textContent='Faltan variables privadas en Vercel: '+missing.join(', ')+'. No intentes conectar hasta completar estas variables.';
 else status.textContent='Variables de servidor completas. Falta confirmar en Meta que App Domains incluya exactamente el dominio mostrado y que Valid OAuth Redirect URIs incluya la URL de retorno completa.';
}
async function checkSocialConnections(){
 const box=$('socialNetworkStatus');box.replaceChildren();
 try{const data=await marketingApi({action:'status'});renderMetaSetup(data.metaSetup);const entries=[['Facebook',data.networks?.Facebook],['Instagram',data.networks?.Instagram],['Telegram',data.networks?.Telegram]];
  for(const [name,connected] of entries){const tile=document.createElement('div');tile.className='progress-tile';const n=document.createElement('strong');n.textContent=connected?'Conectado':'No conectado';const l=document.createElement('small');l.textContent=name;tile.append(n,l);box.append(tile);}
  $('socialStatus').textContent=data.connectionError|| (data.account?'Cuenta Meta conectada: '+data.account:'Estado consultado. Revisa los valores de dominio indicados abajo antes de autorizar.');
 }catch(e){const tile=document.createElement('div');tile.className='progress-tile';tile.textContent='Conexión pendiente de configurar';box.append(tile);$('socialStatus').textContent=e.message;}
}
async function connectMeta(){
 const button=$('connectMeta');button.disabled=true;
 try{
  const status=await marketingApi({action:'status'});renderMetaSetup(status.metaSetup);
  if(!status.metaReady)throw Error('Faltan variables privadas: '+(status.metaSetup?.missing||[]).join(', '));
  if(status.connectionError)throw Error(status.connectionError);
  if(status.metaSetup?.socialOrigin&&status.metaSetup.socialOrigin!==location.origin)throw Error('El dominio de JIMPORT no coincide con SOCIAL_ORIGIN. Abre https://jimport-web.vercel.app y corrige la variable en Vercel.');
  const data=await marketingApi({action:'connect-meta'});if(!data.url)throw Error('Meta no devolvió el enlace de autorización.');location.href=data.url;
 }catch(e){$('socialStatus').textContent='No se pudo iniciar la conexión: '+e.message;button.disabled=false;}
}
function handleMetaReturn(){
 const url=new URL(location.href),result=url.searchParams.get('meta');if(!result)return;
 const reason=url.searchParams.get('reason');
 $('socialStatus').textContent=result==='connected'?'Autorización de Meta completada. '+(reason||'')+'. Se actualizará el estado de Facebook e Instagram.':'Meta no completó la autorización. '+(reason||'Revisa App Domains, Valid OAuth Redirect URIs y los permisos de la aplicación.');
 url.searchParams.delete('meta');url.searchParams.delete('reason');window.history.replaceState({},'',url.toString());
}
$('copyMetaConfig')?.addEventListener('click',async()=>{
 const setup=await marketingApi({action:'status'}).catch(()=>null);const d=setup?.metaSetup;if(!d)return $('metaConfigStatus').textContent='No se pudo recuperar la configuración.';
 const text='META APP DOMAINS: '+(d.appDomain||'No configurado')+'\nVALID OAUTH REDIRECT URI: '+(d.redirectUri||'No configurado')+'\nSOCIAL_ORIGIN: '+(d.socialOrigin||'No configurado');
 try{await navigator.clipboard.writeText(text);$('metaConfigStatus').textContent='Valores copiados. Pégalos en la configuración de Meta.';}catch{$('metaConfigStatus').textContent=text;}
});

async function createCampaignPack(){
 if(!current)return;const p=current;
 const prompt=[
  'Actúa como director de marketing digital y copywriter senior de JIMPORT Ecuador.',
  'Crea un paquete comercial completo para promocionar este producto en Instagram, Facebook y TikTok. No generes precios, descuentos ni cifras monetarias. No inventes datos técnicos: utiliza solo la información confirmada.',
  'Entrega: 1) tres titulares distintos, 2) tres descripciones comerciales adaptadas a cada red, 3) cinco ganchos para videos cortos, 4) un guion vertical de 20 segundos por escenas, 5) textos breves en pantalla, 6) llamada a la acción hacia la ficha exacta del catálogo, 7) hashtags relevantes sin exceso, 8) una sugerencia de calendario de tres publicaciones.',
  'Producto: '+p.title+'. Marca: '+(p.brand||'JIMPORT')+'. Información confirmada: '+(cleanDescription(p.description)||'Usa únicamente la información disponible del catálogo.')+'.',
  'Enlace directo: '+productDestination(p.id)+'. Sitio: jimport-web.vercel.app.',
  'Tono: profesional, convincente, natural y orientado a convertir consultas en ventas. No afirmes que el producto tiene funciones que no estén confirmadas.'
 ].join('\n\n');
 try{await navigator.clipboard.writeText(prompt);window.open('https://chatgpt.com/','_blank','noopener,noreferrer');$('aiState').textContent='Paquete de campaña copiado. Pégalo en ChatGPT para crear los textos y guiones.';}
 catch{$('aiState').textContent='No se pudo copiar automáticamente. Abre el detalle del prompt y copia manualmente.';}
}
$('campaignPack')?.addEventListener('click',createCampaignPack);

$('noPriceConfirm')?.addEventListener('change',controls);
$('saveCreative')?.addEventListener('click',saveCreativeToCloud);
$('refreshLibrary')?.addEventListener('click',loadStudioLibrary);
$('saveCalendar')?.addEventListener('click',saveCalendarItem);
$('refreshCalendar')?.addEventListener('click',loadStudioCalendar);
$('refreshAnalytics')?.addEventListener('click',loadStudioAnalytics);
$('checkSocial')?.addEventListener('click',checkSocialConnections);
$('connectMeta')?.addEventListener('click',connectMeta);

try{const {data,error}=await db.rpc('jimport_is_admin');if(error||!data)throw Error('Entra al administrador con tu cuenta.');$('studio').hidden=false;const r=await fetch('/api/meta-catalog.csv',{cache:'no-store'});if(!r.ok)throw Error('El catálogo aún no está disponible.');try{logo=await img(location.origin+'/assets/logo-jimport.png');}catch{$('aiState').textContent='No se pudo cargar tu logo original; recarga la página.';}await loadDrafts();products=parseCSV(await r.text()).filter(p=>p.availability==='in stock'&&p.id&&p.image_link.startsWith('https://')&&/^[0-9]+[.][0-9]{2} USD$/.test(p.price));await history();populate();refreshProgress();fillVideoProducts();fillCalendarProducts();await refreshStudioVideos();await Promise.all([loadStudioLibrary(),loadStudioCalendar(),loadStudioAnalytics(),checkSocialConnections()]);handleMetaReturn();if(new URLSearchParams(location.search).get('meta')==='connected')await checkSocialConnections();$status.textContent=products.length+' productos disponibles · revisa y aprueba cada publicación antes de enviarla.';}catch(e){$status.textContent=e.message;$('login').hidden=false;}
})();
