(() => {
'use strict';
const PANEL_ID='jimportMarketplaceNewQueue';
const STORE='jimport_marketplace_new_queue_v1';
const KNOWN='jimport_marketplace_known_products_v1';
const ENDPOINT='/api/meta-catalog.csv';
const CREATE_URL='https://www.facebook.com/marketplace/create/item';
const $=id=>document.getElementById(id);
const market=$('marketPanel');
if(!market||$(PANEL_ID))return;
const panel=document.createElement('section');
panel.id=PANEL_ID;
panel.className='step';
panel.style.cssText='margin-top:14px;border:1px solid #45617b;background:#111d2b;border-radius:13px;padding:14px';
panel.innerHTML='<div class="eyebrow">NUEVOS PRODUCTOS · MARKETPLACE</div><h3 style="margin:7px 0">Cola inteligente de publicaciones</h3><p class="muted">Detecta productos agregados al catálogo desde este navegador, prepara título, precio, categoría, descripción y fotos, y deja cada anuncio listo para completar en Marketplace. La publicación final requiere confirmación manual desde tu perfil personal; Meta no ofrece una API pública general para publicar anuncios personales automáticamente.</p><div class="progress-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="progress-tile"><strong id="jmpqPending">0</strong><small>Pendientes</small></div><div class="progress-tile"><strong id="jmpqReady">0</strong><small>Preparados</small></div><div class="progress-tile"><strong id="jmpqDone">0</strong><small>Marcados publicados</small></div></div><div class="actions"><button type="button" id="jmpqRefresh">↻ Detectar productos nuevos</button><button type="button" id="jmpqReset" title="Vuelve a registrar el catálogo actual como punto de partida">Reiniciar detección</button></div><p id="jmpqStatus" class="muted" role="status" aria-live="polite">Cargando cola…</p><div id="jmpqList"></div><small class="muted">La cola se guarda en el almacenamiento local de este navegador. Mantén JIMPORT Studio abierto para la detección periódica; también puedes pulsar Detectar productos nuevos.</small>';
const marketStatus=$('marketStatus');
(marketStatus?.parentElement||market).append(panel);
const parseCSV=text=>{
 const rows=[];let row=[],value='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(value);value='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value);if(row.some(Boolean))rows.push(row);row=[];value='';}else value+=c;}
 if(value||row.length){row.push(value);rows.push(row);}
 const headers=rows.shift()||[];if(headers[0])headers[0]=headers[0].replace(/^\uFEFF/,'');
 return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim();
const photos=p=>[...new Set([p.image_link,...String(p.additional_image_link||'').split(',').map(x=>x.trim())].filter(x=>/^https:\/\//i.test(x||'')))];
const makeListing=p=>{
 const title=clean(p.title).replace(/\s+/g,' ').slice(0,100);
 const price=Number(String(p.price||'').replace(/[^0-9.,]/g,'').replace(',','.'));
 const description=[title,clean(p.description), '📍 JIMPORT Ecuador · Latacunga, calle 10 de Agosto y Paraguay.','📲 WhatsApp: 099 264 9832','🚚 Envíos a todo Ecuador.',p.link?'🌐 Más detalles: '+p.link:''].filter(Boolean).join('\n\n');
 return {title,price:Number.isFinite(price)&&price>0?price.toFixed(2):'',category:clean(p.product_type)||'Electrónica',description,link:p.link||'',images:photos(p)};
};
let queue=read(STORE,[]);
let known=read(KNOWN,null);
const setStatus=(s,bad=false)=>{const el=$('jmpqStatus');if(el){el.textContent=s;el.style.color=bad?'#ffaaaa':'var(--muted)';}};
const copy=async(text,label)=>{if(!text){setStatus('No hay '+label+' disponible.',true);return;}try{await navigator.clipboard.writeText(text);setStatus('✓ '+label+' copiado.');}catch{setStatus('No se pudo copiar automáticamente. Selecciona el campo o usa el botón de nuevo.',true);}};
function render(){
 const list=$('jmpqList');if(!list)return;list.replaceChildren();
 const pending=queue.filter(x=>x.status==='pending'),ready=queue.filter(x=>x.status==='ready'),done=queue.filter(x=>x.status==='done');
 $('jmpqPending').textContent=pending.length;$('jmpqReady').textContent=ready.length;$('jmpqDone').textContent=done.length;
 if(!queue.length){const p=document.createElement('p');p.className='muted';p.textContent='Aún no hay productos nuevos. Los productos que ya existían al instalar esta función no se agregan automáticamente para evitar duplicados.';list.append(p);return;}
 for(const item of [...queue].sort((a,b)=>new Date(b.detected_at)-new Date(a.detected_at))){
  const card=document.createElement('article');card.style.cssText='border:1px solid #354a63;border-radius:12px;padding:12px;margin-top:10px;background:#0c1522';
  const top=document.createElement('div');top.style.cssText='display:flex;gap:10px;align-items:center';
  const img=document.createElement('img');img.src=item.listing.images[0]||'';img.alt=item.listing.title;img.style.cssText='width:76px;height:76px;object-fit:contain;background:white;border-radius:8px';img.loading='lazy';
  const meta=document.createElement('div');meta.style.flex='1';const title=document.createElement('strong');title.textContent=item.listing.title;const detail=document.createElement('small');detail.className='muted';detail.style.display='block';detail.textContent=(item.listing.price?'$'+item.listing.price+' · ':'')+item.listing.category+' · '+(item.status==='done'?'Marcado publicado':item.status==='ready'?'Preparado':'Pendiente');meta.append(title,detail);top.append(img,meta);card.append(top);
  const fields=[['Título',item.listing.title],['Precio',item.listing.price],['Categoría',item.listing.category],['Descripción',item.listing.description],['Enlace',item.listing.link]];
  const actions=document.createElement('div');actions.className='actions';
  fields.forEach(([label,value])=>{const b=document.createElement('button');b.type='button';b.textContent='Copiar '+label.toLowerCase();b.onclick=()=>copy(value,label);actions.append(b);});
  const open=document.createElement('a');open.href=CREATE_URL;open.target='_blank';open.rel='noopener noreferrer';open.textContent='Abrir Marketplace ↗';open.style.cssText='display:inline-block;padding:10px 13px;border-radius:9px;background:#97f4d9;color:#10251f;font-weight:800;text-decoration:none';actions.append(open);
  const downloads=document.createElement('div');downloads.className='ai-carousel-preview';downloads.style.flexWrap='wrap';
  item.listing.images.forEach((url,i)=>{const wrap=document.createElement('div');wrap.style.cssText='width:110px;display:grid;gap:5px';const photo=document.createElement('img');photo.src=url;photo.alt='Foto '+(i+1);photo.style.cssText='width:100px;height:100px;object-fit:contain;background:#fff;border-radius:8px';const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent='Ver / guardar foto '+(i+1);a.style.fontSize='12px';wrap.append(photo,a);downloads.append(wrap);});
  const controls=document.createElement('div');controls.className='actions';
  if(item.status!=='done'){const prep=document.createElement('button');prep.type='button';prep.textContent=item.status==='ready'?'Actualizar ficha':'Marcar como preparado';prep.onclick=()=>{item.status='ready';write(STORE,queue);render();setStatus('Ficha preparada. Revisa todos los datos antes de publicar.');};const doneBtn=document.createElement('button');doneBtn.type='button';doneBtn.textContent='Confirmar que ya publiqué';doneBtn.onclick=()=>{if(!confirm('¿Confirmas que este producto ya se publicó en Marketplace?'))return;item.status='done';item.published_at=new Date().toISOString();write(STORE,queue);render();};controls.append(prep,doneBtn);}else{const undo=document.createElement('button');undo.type='button';undo.textContent='Volver a pendientes';undo.onclick=()=>{item.status='pending';delete item.published_at;write(STORE,queue);render();};controls.append(undo);}
  card.append(actions,downloads,controls);list.append(card);
 }
}
async function detect(){
 const btn=$('jmpqRefresh');if(btn)btn.disabled=true;setStatus('Consultando el catálogo de JIMPORT…');
 try{
  const res=await fetch(ENDPOINT,{cache:'no-store'});if(!res.ok)throw Error('No se pudo consultar el catálogo (HTTP '+res.status+').');
  const products=parseCSV(await res.text()).filter(p=>p.id&&p.availability==='in stock');
  const ids=products.map(p=>String(p.id));
  if(!Array.isArray(known)){
   known=ids;write(KNOWN,known);render();setStatus('Primera sincronización completada: '+ids.length+' productos existentes registrados como punto de partida. Los próximos productos nuevos se detectarán automáticamente.');return;
  }
  const knownSet=new Set(known),existing=new Set(queue.map(x=>String(x.product_id)));
  const fresh=products.filter(p=>!knownSet.has(String(p.id))&&!existing.has(String(p.id)));
  const now=new Date().toISOString();
  for(const p of fresh)queue.push({product_id:String(p.id),listing:makeListing(p),status:'pending',detected_at:now});
  known=[...new Set([...known,...ids])];write(KNOWN,known);write(STORE,queue);render();
  setStatus(fresh.length?'Se detectaron '+fresh.length+' producto(s) nuevo(s). Sus fichas están listas para revisar.':'Sin productos nuevos. Catálogo revisado: '+products.length+' productos disponibles.');
 }catch(e){setStatus('No se pudo detectar: '+e.message,true);}finally{if(btn)btn.disabled=false;}
}
$('jmpqRefresh').addEventListener('click',detect);
$('jmpqReset').addEventListener('click',async()=>{if(!confirm('¿Registrar todo el catálogo actual como punto de partida? La cola existente se conservará, pero los productos actuales no se volverán a detectar.'))return;try{const r=await fetch(ENDPOINT,{cache:'no-store'});if(!r.ok)throw Error('No se pudo consultar el catálogo.');known=parseCSV(await r.text()).filter(p=>p.id).map(p=>String(p.id));write(KNOWN,known);setStatus('Punto de partida actualizado. No se borró la cola de publicaciones.');}catch(e){setStatus(e.message,true);}});
detect();
setInterval(detect,10*60*1000);
})();