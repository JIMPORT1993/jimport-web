(function(){
'use strict';
const $=id=>document.getElementById(id), client=()=>window.JIMPORT_ADMIN_CLIENT;
const selected=new Set(), edits=new Map(); let products=[],busy=false,live=false,connected=false; const history=new Map(), results=new Map();
const safeUrl=v=>{try{const u=new URL(v,location.origin);return u.protocol==='https:'?u.href:null;}catch{return null;}};
const photos=p=>[...new Set([p.image_url,...(Array.isArray(p.gallery_images)?p.gallery_images:[])].map(v=>typeof v==='string'?v:v?.url).filter(Boolean).map(safeUrl).filter(Boolean))];
const status=t=>{$('mlStatus').textContent=t;};
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
async function call(action,data={}){
  const session=(await client().auth.getSession()).data.session;if(!session)throw Error('Inicia sesión.');
  const r=await fetch('/api/mercadolibre/callback',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...data})});
  const j=await r.json();if(!r.ok)throw Error(j.error||'No se pudo conectar.');return j;
}
async function guard(fn){if(busy)return;busy=true;try{await fn();}catch(e){status(e.message);if($('mlDialog')?.open)$('mlResult').textContent=e.message;}finally{busy=false;}}
async function all(table,columns){
  let out=[];for(let from=0;;from+=500){const {data,error}=await client().from(table).select(columns).order(table==='products'?'id':'product_id').range(from,from+499);if(error)throw Error(error.message);out.push(...data);if(data.length<500)return out;}
}
function filtered(){const q=$('mlSearch').value.toLowerCase().trim();return products.filter(p=>[p.name,p.brand,p.model,p.category].join(' ').toLowerCase().includes(q));}
function values(p){const saved=history.get(p.id)?.draft;return edits.get(p.id)||(saved?{category:saved.category_id,type:saved.listing_type_id,attrs:JSON.stringify(saved.attributes||[]),price:String(saved.price),quantity:String(saved.available_quantity)}:null)||{category:'',type:'',attrs:'[]',price:String(p.price??''),quantity:p.quantity==null?'':String(p.quantity)};}
function payload(p){
  const v=values(p);let attrs=JSON.parse(v.attrs);if(!Array.isArray(attrs))throw Error('Atributos deben ser una lista JSON.');
  if(p.active===false)throw Error('Producto inactivo.');
  const quantity=Number(v.quantity),price=Number(v.price);
  if(!/^MEC\d+$/.test(v.category)||!v.type||!(price>0)||!Number.isInteger(quantity)||quantity<1||p.quantity==null||quantity>p.quantity||!photos(p).length)throw Error('Faltan categoría MEC, modalidad, precio, stock disponible o fotos.');
  return {title:String(p.name).trim().slice(0,60),category_id:v.category,price,currency_id:'USD',available_quantity:quantity,buying_mode:'buy_it_now',listing_type_id:v.type,condition:'new',pictures:photos(p).map(source=>({source})),seller_custom_field:'JIMPORT-'+p.id,attributes:attrs};
}
function render(){
  const list=$('mlList');list.replaceChildren();const rows=filtered();$('mlCount').textContent=selected.size+' seleccionados · '+rows.length+' productos';
  for(const p of rows){const tr=el('article');tr.className='ml-row';const check=el('input');check.type='checkbox';check.checked=selected.has(p.id);check.setAttribute('aria-label','Seleccionar '+p.name);check.onchange=()=>{check.checked?selected.add(p.id):selected.delete(p.id);$('mlCount').textContent=selected.size+' seleccionados · '+rows.length+' productos';};
    const image=el('img');if(photos(p)[0])image.src=photos(p)[0];image.alt='';image.loading='lazy';
    const desc=el('div');desc.append(el('strong',p.name),el('small',(p.brand||'')+' · '+(p.model||'')+' · $'+Number(p.price||0).toFixed(2)+' · '+(p.quantity??'Sin stock confirmado')+' uds · '+photos(p).length+' fotos'));
    const h=history.get(p.id), r=results.get(p.id);desc.append(el('small',r||({pending:'Preparado',publishing:'En envío / revisar',published:'Publicado',uncertain:'Incierto — no repetir',failed:'Revisar ficha'}[h?.status]||'Pendiente')+(h?.item_id?' · '+h.item_id:''))); const button=el('button','Preparar ficha');button.type='button';button.className='button button-outline';button.onclick=()=>edit(p);
    tr.append(check,image,desc,button);list.append(tr);
  }
}
function edit(p){
 const d=$('mlDialog'),v=values(p);$('mlTitle').textContent=p.name;$('mlPhotos').replaceChildren(...photos(p).map(url=>{const i=el('img');i.src=url;i.alt='Foto del catálogo';return i;}));
 $('mlCategory').value=v.category;$('mlType').value=v.type;$('mlPrice').value=v.price;$('mlQty').value=v.quantity;$('mlAttrs').value=v.attrs;$('mlResult').textContent='Stock confirmado: '+(p.quantity??'no disponible')+' · '+photos(p).length+' fotos. La ficha es un borrador, no una publicación.';
 function save(){edits.set(p.id,{category:$('mlCategory').value.trim(),type:$('mlType').value.trim(),price:$('mlPrice').value,quantity:$('mlQty').value,attrs:$('mlAttrs').value});}
 $('mlSave').onclick=()=>guard(async()=>{save();selected.add(p.id);if(connected){const r=await call('save',{productId:p.id,payload:payload(p)});await loadHistory();results.set(p.id,r.status==='pending'?'Borrador guardado':r.status);}d.close();render();});
 $('mlSuggest').onclick=()=>guard(async()=>{const j=await call('metadata',{title:p.name});$('mlResult').textContent=JSON.stringify(j,null,2);});
 $('mlValidate').onclick=()=>guard(async()=>{save();const j=await call('validate',{productId:p.id,payload:payload(p)});$('mlResult').textContent=(j.valid?'Validación aceptada':'Revisar requisitos')+'\n'+JSON.stringify(j.details,null,2);});
 d.showModal();
}
async function load(){const role=await client().rpc('jimport_is_admin');if(role.error||role.data!==true)throw Error('Acceso restringido.');const [rows,inv]=await Promise.all([all('products','id,name,brand,model,category,price,active,image_url,gallery_images,description'),all('jimport_inventory_private','product_id,quantity')]);const stock=new Map(inv.map(x=>[x.product_id,x.quantity]));products=rows.filter(p=>p.active!==false).map(p=>({...p,quantity:stock.get(p.id)??null}));selected.clear();edits.clear();results.clear();render();status('Catálogo leído. No se modificó ningún dato.');}
async function loadHistory(){history.clear();if(!connected)return;for(let offset=0;;offset+=500){const j=await call('history',{offset});for(const row of j.rows)history.set(row.product_id,row);if(j.rows.length<500)break;}}
async function connection(){const j=await call('status');connected=j.connected;live=j.livePublishing;$('mlConnect').disabled=!j.configured;$('mlDisconnect').disabled=!connected;$('mlPublish').disabled=!live||!connected;$('mlSync').disabled=!live||!connected;$('mlBatchValidate').disabled=!connected;$('mlReconcile').disabled=!connected;$('mlConnection').textContent=connected?'Cuenta conectada: '+j.seller+(live?' · Envío real habilitado':' · Modo seguro: no publica'):j.configured?'Aplicación lista. Conecta tu cuenta de vendedor.':'Falta JIMPORT_ML_CLIENT_SECRET en Vercel.';await loadHistory();render();}
async function batch(action){
 const rows=products.filter(p=>selected.has(p.id));
 if(!rows.length)throw Error('Selecciona productos.');
 if(['publish','sync'].includes(action)&&!confirm((action==='publish'?'Crear publicaciones reales':'Actualizar precio y stock reales')+' de '+rows.length+' productos en Mercado Libre. Pueden aplicarse comisiones. ¿Continuar?'))return;
 let ok=0,failed=0;
 for(let i=0;i<rows.length;i++){
   const p=rows[i];status((i+1)+'/'+rows.length+' · '+p.name);
   try{
     const data={productId:p.id,confirm:action==='publish'||action==='sync'};
     if(['validate','publish'].includes(action))data.payload=payload(p);
     const r=await call(action,data);
     const done=action==='validate'?r.valid:r.status==='published';
     if(done)ok++;else failed++;
     results.set(p.id,action==='validate'?(r.valid?'Validada sin publicar':'Validación rechazada: '+JSON.stringify(r.details).slice(0,450)):(r.detail||r.status)+(r.item_id?' · '+r.item_id:''));
   }catch(e){failed++;results.set(p.id,e.message);}
   render();
 }
 await loadHistory();render();status('Lote terminado: '+ok+' correctos · '+failed+' por revisar.');
}
function mount(){
 if($('jimportMLPanel'))return;const root=$('dashboard');if(!root)return;
 const panel=el('section');panel.id='jimportMLPanel';panel.className='panel';
 panel.innerHTML='<h2>Mercado Libre Ecuador</h2><p id="mlConnection">Consulta el estado de conexión.</p><div class="ml-actions"><button type="button" class="button" id="mlConnect" disabled>Conectar cuenta</button><button type="button" class="button button-outline" id="mlDisconnect" disabled>Desconectar</button><button type="button" class="button button-outline" id="mlLoad">Cargar catálogo y comprobar conexión</button></div><p>Prepara fichas, valida y comprueba publicaciones por SKU. El envío real solo se habilita después de las pruebas. No se modifica el catálogo ni el ERP.</p><input id="mlSearch" placeholder="Buscar producto, marca o modelo" aria-label="Buscar productos"><div class="ml-actions"><button type="button" id="mlSelect" class="button button-outline">Seleccionar resultados</button><button type="button" id="mlClear" class="button button-outline">Quitar selección</button><button type="button" id="mlDownload" class="button button-outline">Exportar borradores JSON</button><button type="button" class="button button-outline" id="mlBatchValidate" disabled>Validar seleccionados sin publicar</button><button type="button" class="button button-outline" id="mlReconcile" disabled>Comprobar SKU publicados</button><button type="button" class="button" id="mlPublish" disabled>Publicar seleccionados</button><button type="button" class="button button-outline" id="mlSync" disabled>Actualizar precio y stock</button></div><p id="mlCount"></p><p id="mlStatus" role="status"></p><div id="mlList"></div><dialog id="mlDialog"><h3 id="mlTitle"></h3><div id="mlPhotos"></div><label>Categoría Mercado Libre Ecuador (MEC)<input id="mlCategory"></label><label>Tipo de publicación (revisar modalidad y comisiones)<input id="mlType"></label><label>Precio USD<input id="mlPrice" type="number" min="0.01" step="0.01"></label><label>Cantidad a ofrecer<input id="mlQty" type="number" min="1" step="1"></label><label>Atributos oficiales (JSON)<textarea id="mlAttrs" rows="4"></textarea></label><div class="ml-actions"><button type="button" id="mlSuggest">Consultar categorías y modalidades</button><button type="button" id="mlValidate">Validar sin publicar</button><button type="button" id="mlSave">Guardar borrador</button><button type="button" id="mlClose">Cerrar</button></div><pre id="mlResult"></pre></dialog>';
 root.prepend(panel);const nav=document.querySelector('.admin-quicknav');if(nav){const a=el('a','Mercado Libre');a.href='#jimportMLPanel';nav.append(a);}
 $('mlLoad').onclick=()=>guard(async()=>{await load();await connection();});
 for(const [id,action] of [['mlBatchValidate','validate'],['mlPublish','publish'],['mlSync','sync'],['mlReconcile','reconcile']])$(id).onclick=()=>guard(()=>batch(action));
 $('mlConnect').onclick=()=>guard(async()=>{const j=await call('connect');location.assign(j.url);});
 $('mlDisconnect').onclick=()=>guard(async()=>{await call('disconnect');await connection();status('Conexión de este navegador eliminada.');});
 $('mlSearch').oninput=render;$('mlSelect').onclick=()=>{filtered().forEach(p=>selected.add(p.id));render();};$('mlClear').onclick=()=>{selected.clear();render();};
 $('mlClose').onclick=()=>$('mlDialog').close();
 $('mlDownload').onclick=()=>{const rows=products.filter(p=>selected.has(p.id)).map(p=>({web_id:p.id,name:p.name,description:p.description,photos:photos(p),stock:p.quantity,...values(p)}));if(!rows.length){status('Selecciona los productos.');return;}const url=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='jimport-mercadolibre-borradores.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 window.addEventListener('jimport-admin-ready',()=>guard(async()=>{await load();await connection();}));
 const outcome=new URLSearchParams(location.search).get('ml');if(outcome)status(outcome==='connected'?'Autorización recibida. Comprueba conexión.':'No se completó la autorización: '+outcome);
}
mount();
})();
