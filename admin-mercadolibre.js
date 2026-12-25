(function(){
'use strict';
const $=id=>document.getElementById(id), client=()=>window.JIMPORT_ADMIN_CLIENT;
const LIMIT=15;
const selected=new Set(), edits=new Map(); let products=[],busy=false,live=false,connected=false,stop=false,quota=null,quotaError=''; const history=new Map(), results=new Map();
const safeUrl=v=>{try{const u=new URL(v,location.origin);return u.protocol==='https:'?u.href:null;}catch{return null;}};
const photos=p=>[...new Set([p.image_url,...(Array.isArray(p.gallery_images)?p.gallery_images:[])].map(v=>typeof v==='string'?v:v?.url).filter(Boolean).map(safeUrl).filter(Boolean))];
const status=t=>{$('mlStatus').textContent=t;};
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
async function call(action,data={}){
  const session=(await client().auth.getSession()).data.session;if(!session)throw Error('Inicia sesión.');
  const r=await fetch('/api/mercadolibre/callback',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...data})});
  const j=await r.json();if(!r.ok){const e=Error(j.error||'No se pudo conectar.');e.httpStatus=r.status;throw e;}return j;
}
async function guard(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message);if($('mlDialog')?.open)$('mlResult').textContent=e.message;}finally{busy=false;render();}}
async function all(table,columns){
  let out=[];for(let from=0;;from+=500){const {data,error}=await client().from(table).select(columns).order(table==='products'?'id':'product_id').range(from,from+499);if(error)throw Error(error.message);out.push(...data);if(data.length<500)return out;}
}
const localOK=p=>p.quantity>=1&&Number(p.price)>0&&photos(p).length>0;
const blocked=p=>['published','publishing','uncertain'].includes(history.get(p.id)?.status);
const recoverable=p=>{const h=history.get(p.id);return h?.status==='uncertain'&&!h.item_id&&/^Respuesta de creación no confirmada \(HTTP 400\): Listing type is temporarily unavailable\. Please try again;? · Comprueba el SKU\.$/.test(String(h.detail||''));};
const preparable=p=>!blocked(p)||recoverable(p);
const ready=p=>history.get(p.id)?.status==='pending'&&history.get(p.id)?.draft?.listing_type_id==='free'&&String(history.get(p.id)?.detail||'').startsWith('VALIDADO:')&&localOK(p);
const chosen=()=>products.filter(p=>selected.has(p.id));
function filtered(){
  const q=$('mlSearch').value.toLowerCase().trim(), view=$('mlView').value;
  return products.filter(p=>[p.name,p.brand,p.model,p.category].join(' ').toLowerCase().includes(q)&&
    (view==='all'||(view==='selected'&&selected.has(p.id))||(view==='ready'&&ready(p))||
    (view==='pending'&&!ready(p)&&!blocked(p))||(view==='published'&&history.get(p.id)?.status==='published')||
    (view==='blocked'&&['publishing','uncertain'].includes(history.get(p.id)?.status))));
}
function values(p){const saved=history.get(p.id)?.draft,v=edits.get(p.id)||(saved?{category:saved.category_id,attrs:JSON.stringify(saved.attributes||[]),price:String(saved.price)}:null)||{category:'',attrs:'[]',price:String(p.price??'')};return {...v,type:'free',quantity:'1'};}
function payload(p){
  const v=values(p);let attrs=JSON.parse(v.attrs);if(!Array.isArray(attrs))throw Error('Atributos deben ser una lista JSON.');
  if(p.active===false)throw Error('Producto inactivo.');
  const price=Number(v.price);
  if(!/^MEC\d+$/.test(v.category)||!(price>0)||!localOK(p))throw Error('Faltan categoría MEC, precio, stock disponible o fotos.');
  return {title:String(p.name).trim().slice(0,60),category_id:v.category,price,currency_id:'USD',available_quantity:1,buying_mode:'buy_it_now',listing_type_id:'free',condition:'new',pictures:photos(p).map(source=>({source})),seller_custom_field:'JIMPORT-'+p.id,attributes:attrs};
}
function updateSelection(){
  const rows=chosen(), valid=rows.filter(ready).length, remaining=quota?.remaining;
  $('mlCount').textContent=selected.size+' / '+LIMIT+' seleccionados · '+valid+' validados para publicar';
  $('mlSelectedProgress').value=selected.size;
  $('mlQuota').textContent=quota?quota.active+' de '+quota.limit+' publicaciones gratuitas activas · '+remaining+' cupos disponibles':(quotaError||'Cupo de Mercado Libre pendiente de comprobar.');
  const canPublish=connected&&live&&rows.length>0&&rows.every(ready)&&quota!==null&&rows.length<=remaining;
  $('mlPublish').disabled=busy||!canPublish;
  $('mlPublish').textContent='Publicar '+(rows.length||'')+' seleccionados gratis';
  $('mlSelectionHint').textContent=!rows.length?'Marca los productos que tú quieras publicar.':!connected?'Conecta tu cuenta para validar y publicar.':rows.some(p=>history.get(p.id)?.status==='published')?'Quita de la selección los productos ya publicados para evitar duplicados.':rows.some(p=>!ready(p))?'Prepara o revisa las fichas seleccionadas antes de publicar. Los rechazos explícitos se verifican por SKU antes de revalidar.':quota===null?'Comprueba el cupo de la cuenta antes de publicar.':rows.length>remaining?'Hay menos cupos que productos seleccionados. Quita '+(rows.length-remaining)+' de la selección.':!live?'El envío real está deshabilitado.':'Las fichas seleccionadas están listas para una última revisión de Mercado Libre.';
  $('mlPrepareSelected').disabled=busy||!connected||!rows.some(preparable);
  $('mlBatchValidate').disabled=busy||!connected||!rows.length;
  $('mlReconcile').disabled=busy||!connected||!rows.length;
  $('mlSync').disabled=busy||!connected||!live||!rows.length;
  $('mlClear').disabled=busy||!rows.length;
  $('mlLoad').disabled=busy;
  $('mlRefreshQuota').disabled=busy||!connected;
}
function render(){
  const list=$('mlList');if(!list)return;list.replaceChildren();const rows=filtered();
  const valid=products.filter(ready).length, review=products.filter(p=>history.get(p.id)?.status==='failed').length, published=products.filter(p=>history.get(p.id)?.status==='published').length;
  $('mlSummary').textContent=valid+' validados · '+review+' por revisar · '+published+' registrados como publicados · '+(products.length-valid-review-published)+' pendientes/otros · '+rows.length+' visibles';
  updateSelection();
  for(const p of rows){const tr=el('article');tr.className='ml-row'+(selected.has(p.id)?' ml-selected':'');const check=el('input');check.type='checkbox';check.checked=selected.has(p.id);check.disabled=busy||(!check.checked&&selected.size>=LIMIT);check.setAttribute('aria-label','Seleccionar '+p.name);check.onchange=()=>{if(busy)return;if(check.checked&&selected.size>=LIMIT){check.checked=false;status('Máximo '+LIMIT+' productos. Quita alguno para elegir otro.');return;}check.checked?selected.add(p.id):selected.delete(p.id);render();};
    const image=el('img');if(photos(p)[0])image.src=photos(p)[0];image.alt='';image.loading='lazy';
    const desc=el('div');desc.append(el('strong',p.name),el('small',(p.brand||'')+' · '+(p.model||'')+' · $'+Number(p.price||0).toFixed(2)+' · Stock web: '+(p.quantity??'Sin confirmar')+' · '+photos(p).length+' fotos'));
    const h=history.get(p.id), r=results.get(p.id);desc.append(el('small',r||h?.detail||({pending:'Preparado',publishing:'En envío / revisar',published:'Publicado',uncertain:'Incierto — no repetir',failed:'Revisar ficha'}[h?.status]||'Pendiente')+(h?.item_id?' · '+h.item_id:''))); const button=el('button','Preparar ficha');button.type='button';button.className='button button-outline';button.disabled=busy||blocked(p);button.onclick=()=>edit(p);
    tr.append(check,image,desc,button);list.append(tr);
  }
  if(!rows.length)list.append(el('p','No hay productos en esta vista.'));
}
function edit(p){
 const d=$('mlDialog'),v=values(p);$('mlTitle').textContent=p.name;$('mlPhotos').replaceChildren(...photos(p).map(url=>{const i=el('img');i.src=url;i.alt='Foto del catálogo';return i;}));
 $('mlCategory').value=v.category;$('mlType').value='free';$('mlPrice').value=v.price;$('mlQty').value='1';$('mlAttrs').value=v.attrs;$('mlResult').textContent='Stock confirmado: '+(p.quantity??'no disponible')+' · '+photos(p).length+' fotos. La ficha es un borrador, no una publicación.';
 function save(){edits.set(p.id,{category:$('mlCategory').value.trim(),type:$('mlType').value.trim(),price:$('mlPrice').value,quantity:$('mlQty').value,attrs:$('mlAttrs').value});}
 $('mlSave').onclick=()=>guard(async()=>{save();if(connected){const r=await call('save',{productId:p.id,payload:payload(p)});await loadHistory();results.set(p.id,r.status==='pending'?'Borrador guardado':r.status);}d.close();render();});
 $('mlSuggest').onclick=()=>guard(async()=>{const j=await call('metadata',{title:p.name});$('mlResult').textContent=JSON.stringify(j,null,2);});
 $('mlValidate').onclick=()=>guard(async()=>{save();const j=await call('validate',{productId:p.id,payload:payload(p)});$('mlResult').textContent=(j.valid?'Validación aceptada':'Revisar requisitos')+'\n'+JSON.stringify(j.details,null,2);await loadHistory();render();});
 d.showModal();
}
async function load(){const role=await client().rpc('jimport_is_admin');if(role.error||role.data!==true)throw Error('Acceso restringido.');const [rows,inv]=await Promise.all([all('products','id,name,brand,model,category,price,active,image_url,gallery_images,description'),all('jimport_inventory_private','product_id,quantity')]);const stock=new Map(inv.map(x=>[x.product_id,x.quantity]));products=rows.filter(p=>p.active!==false).map(p=>({...p,quantity:stock.get(p.id)??null}));for(const id of selected)if(!products.some(p=>p.id===id))selected.delete(id);edits.clear();results.clear();render();status('Catálogo leído. No se modificó ningún dato.');}
async function loadHistory(){history.clear();if(!connected)return;for(let offset=0;;offset+=500){const j=await call('history',{offset});for(const row of j.rows)history.set(row.product_id,row);if(j.rows.length<500)break;}}
async function refreshQuota(){
  quota=null;quotaError='';
  if(connected){try{quota=await call('quota');}catch(e){quotaError=e.message;}}
  render();
}
async function connection(){
  quota=null;const j=await call('status');connected=j.connected;live=j.livePublishing;$('mlConnect').disabled=!j.configured;$('mlDisconnect').disabled=!connected;$('mlConnection').textContent=connected?'Cuenta conectada: '+j.seller+(live?' · Envío real habilitado':' · Modo seguro: no publica'):j.configured?'Aplicación lista. Conecta tu cuenta de vendedor.':'Falta JIMPORT_ML_CLIENT_SECRET en Vercel.';
  await loadHistory();await refreshQuota();render();
}
async function prepareSelected(){
 if(!connected)throw Error('Conecta la cuenta primero.');
 const rows=chosen().filter(p=>preparable(p)&&(!ready(p)||$('mlRedo').checked));
 if(!rows.length){status('La selección ya está validada o tiene publicaciones registradas.');return;}
 let passed=0,review=0,errors=0;stop=false;$('mlPause').disabled=false;$('mlProgress').max=rows.length;$('mlProgress').value=0;
 try{for(let i=0;i<rows.length&&!stop;i++){
 const p=rows[i];status('Preparando '+(i+1)+'/'+rows.length+' · '+p.name);
 try{const r=await call('repairPrepare',{productId:p.id,mode:'free'});if(r.valid)passed++;else review++;edits.delete(p.id);results.set(p.id,r.detail||r.status);history.set(p.id,{...r,product_id:p.id});}
 catch(e){errors++;results.set(p.id,e.message);if([401,403,429,503].includes(e.httpStatus)){status('Pausa: '+e.message);stop=true;}}
 $('mlProgress').value=i+1;render();
 if(!stop)await new Promise(r=>setTimeout(r,180));
 }
 await loadHistory();render();status((stop?'Preparación pausada':'Preparación terminada')+': '+passed+' validados · '+review+' por revisar · '+errors+' errores. No se publicaron anuncios.');
 }finally{$('mlPause').disabled=true;}
}
async function batch(action){
 const rows=chosen();
 if(!rows.length||rows.length>LIMIT)throw Error('Selecciona de 1 a '+LIMIT+' productos.');
 if(action==='publish'){
   if(!live||!connected||!rows.every(ready))throw Error('Selecciona únicamente fichas gratuitas validadas y con existencias.');
   await refreshQuota();
   if(!quota||rows.length>quota.remaining)throw Error('No hay cupos gratuitos suficientes confirmados. Revisa la selección.');
   if(!confirm('Publicar solamente los '+rows.length+' productos que elegiste, con 1 unidad por producto y modalidad gratuita. Mercado Libre comprobará cupo y costo cero antes de cada envío. ¿Continuar?'))return;
 }else if(action==='sync'&&!confirm('Actualizar los productos gratuitos vinculados de la selección (máximo 1 unidad por anuncio). ¿Continuar?'))return;
 let ok=0,failed=0,paused=false;
 for(let i=0;i<rows.length;i++){
   const p=rows[i];status((i+1)+'/'+rows.length+' · '+p.name);
   try{
     const data={productId:p.id,confirm:action==='publish'||action==='sync'};
     if(['validate','publish'].includes(action))data.payload=payload(p);
     if(action==='publish')data.selection=rows.map(product=>product.id);
     const r=await call(action,data);
     const done=action==='validate'?r.valid:r.status==='published';
     if(done){ok++;if(action==='publish')selected.delete(p.id);}else failed++;
     results.set(p.id,action==='validate'?(r.valid?'Validada sin publicar':'Validación rechazada: '+JSON.stringify(r.details).slice(0,450)):(r.detail||r.status)+(r.item_id?' · '+r.item_id:''));
     if(action==='publish'&&(r.status==='uncertain'||r.status==='publishing'||/cupo|límite|costo cero/i.test(r.detail||''))){paused=true;break;}
   }catch(e){failed++;results.set(p.id,e.message);if(action==='publish'&&(!e.httpStatus||[401,403,409,429,503].includes(e.httpStatus))){paused=true;break;}}
   render();
 }
 await loadHistory();if(action==='publish'||action==='sync'||action==='reconcile')await refreshQuota();render();status((paused?'Lote pausado por seguridad':'Lote terminado')+': '+ok+' correctos · '+failed+' por revisar. No se crearon anuncios de pago.');
}
function mount(){
 if($('jimportMLPanel'))return;const root=$('dashboard');if(!root)return;
 const panel=el('section');panel.id='jimportMLPanel';panel.className='panel';
 panel.innerHTML=`<h2>Mercado Libre Ecuador</h2>
 <p id="mlConnection">Consulta el estado de conexión.</p>
 <div class="ml-actions"><button type="button" class="button" id="mlConnect" disabled>Conectar cuenta</button><button type="button" class="button button-outline" id="mlDisconnect" disabled>Desconectar</button><button type="button" class="button button-outline" id="mlLoad">Cargar catálogo y comprobar conexión</button></div>
 <div class="ml-selection"><h3>Elige hasta 15 productos de tu catálogo</h3>
 <p id="mlQuota" role="status">Cupo pendiente de comprobar.</p><button type="button" class="button button-outline" id="mlRefreshQuota" disabled>Actualizar cupo</button>
 <p id="mlCount" aria-live="polite">0 / 15 seleccionados</p><progress id="mlSelectedProgress" value="0" max="15"></progress>
 <p>Modalidad gratuita · 1 unidad por publicación · Hasta 25 ventas gratuitas de productos nuevos al año, según Mercado Libre. El inventario de JIMPORT no cambia.</p>
 <div class="ml-actions"><button type="button" class="button" id="mlPrepareSelected" disabled>Preparar y validar seleccionados</button><button type="button" class="button button-outline" id="mlPause" disabled>Pausar preparación</button><button type="button" class="button" id="mlPublish" disabled>Publicar seleccionados gratis</button><button type="button" id="mlClear" class="button button-outline">Quitar selección</button></div>
 <p id="mlSelectionHint"></p><label><input type="checkbox" id="mlRedo"> Volver a validar fichas ya aceptadas</label>
 <progress id="mlProgress" value="0" max="1"></progress></div>
 <p id="mlSummary" role="status"></p>
 <div class="ml-search"><input id="mlSearch" placeholder="Buscar producto, marca o modelo" aria-label="Buscar productos"><select id="mlView" aria-label="Filtrar productos"><option value="all">Todos los productos</option><option value="selected">Solo seleccionados</option><option value="ready">Validados gratis</option><option value="pending">Pendientes / revisar</option><option value="published">Publicados registrados</option><option value="blocked">Envíos inciertos</option></select></div>
 <p id="mlStatus" role="status"></p><div id="mlList"></div>
 <div class="ml-actions"><button type="button" id="mlDownload" class="button button-outline">Exportar borradores JSON</button><button type="button" id="mlBatchValidate" class="button button-outline" disabled>Revalidar fichas seleccionadas</button><button type="button" id="mlReconcile" class="button button-outline" disabled>Comprobar SKU publicados</button><button type="button" id="mlSync" class="button button-outline" disabled>Actualizar precio y stock</button></div>
 <dialog id="mlDialog"><h3 id="mlTitle"></h3><div id="mlPhotos"></div><label>Categoría Mercado Libre Ecuador (MEC)<input id="mlCategory"></label><label>Tipo de publicación<input id="mlType" value="free" readonly></label><label>Precio USD<input id="mlPrice" type="number" min="0.01" step="0.01"></label><label>Cantidad a ofrecer (máximo 1)<input id="mlQty" type="number" min="1" max="1" value="1" readonly></label><label>Atributos oficiales (JSON)<textarea id="mlAttrs" rows="4"></textarea></label><div class="ml-actions"><button type="button" id="mlSuggest">Consultar categorías y modalidades</button><button type="button" id="mlValidate">Validar sin publicar</button><button type="button" id="mlSave">Guardar borrador</button><button type="button" id="mlClose">Cerrar</button></div><pre id="mlResult"></pre></dialog>`;
 root.prepend(panel);const nav=document.querySelector('.admin-quicknav');if(nav){const a=el('a','Mercado Libre');a.href='#jimportMLPanel';nav.append(a);}
 $('mlLoad').onclick=()=>guard(async()=>{await load();await connection();});
 $('mlPrepareSelected').onclick=()=>guard(prepareSelected);$('mlPause').onclick=()=>{stop=true;};
 $('mlRefreshQuota').onclick=()=>guard(refreshQuota);
 for(const [id,action] of [['mlBatchValidate','validate'],['mlPublish','publish'],['mlSync','sync'],['mlReconcile','reconcile']])$(id).onclick=()=>guard(()=>batch(action));
 $('mlConnect').onclick=()=>guard(async()=>{const j=await call('connect');location.assign(j.url);});
 $('mlDisconnect').onclick=()=>guard(async()=>{await call('disconnect');await connection();status('Conexión de este navegador eliminada.');});
 $('mlSearch').oninput=render;$('mlView').onchange=render;$('mlClear').onclick=()=>{selected.clear();render();};
 $('mlClose').onclick=()=>$('mlDialog').close();
 $('mlDownload').onclick=()=>{const rows=products.filter(p=>selected.has(p.id)).map(p=>({web_id:p.id,name:p.name,description:p.description,photos:photos(p),stock:p.quantity,...values(p)}));if(!rows.length){status('Selecciona los productos.');return;}const url=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='jimport-mercadolibre-borradores.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 window.addEventListener('jimport-admin-ready',()=>guard(async()=>{await load();await connection();}));
 render();
 const outcome=new URLSearchParams(location.search).get('ml');if(outcome)status(outcome==='connected'?'Autorización recibida. Comprueba conexión.':'No se completó la autorización: '+outcome);
}
mount();
})();
