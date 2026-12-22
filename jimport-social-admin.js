(()=>{
'use strict';
const d=document.getElementById('dashboard');if(!d||document.getElementById('jimportSocialStudioLink'))return;
const section=document.createElement('section');section.id='jimportSocialStudioLink';section.className='panel';
section.innerHTML='<div style="padding:20px;border-radius:16px;background:linear-gradient(135deg,#132236,#253b53);color:white"><h2 style="color:white;margin:0 0 8px">Republicación masiva con IA · Facebook e Instagram</h2><p style="color:white">Vuelve a publicar todo tu catálogo con descripciones comerciales originales generadas con IA, emojis, beneficios y todas las fotos. Incluye WhatsApp, enlace a JIMPORT y ficha del producto. Sin precios ni anuncios pagados.</p><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button type="button" id="jimportBulkPublish" style="padding:13px 18px;background:#92ffdb;color:#12352a;border:0;border-radius:8px;font-weight:800;cursor:pointer">Publicar todo con IA / continuar pendientes</button><button type="button" id="jimportBulkCheck" class="button button-outline">Previsualizar texto IA sin publicar</button><button type="button" id="jimportBulkTrack" class="button button-outline">Verificar publicados y pendientes</button><button type="button" id="jimportBulkRelease" class="button button-outline" disabled>Habilitar eliminadas verificadas</button><button type="button" id="jimportBulkStop" class="button button-outline" disabled>Detener después del envío actual</button><a href="/social-studio.html" style="color:#92ffdb;text-decoration:underline">Abrir Social Studio / conectar Meta</a></div><p style="color:#d9e8ef;font-size:13px">Mantén esta página abierta. Esta es una nueva campaña: incluye los productos publicados anteriormente. No repite envíos de esta nueva campaña. Si Meta o Gemini alcanzan su cupo, todos los pendientes podrán retomarse con el mismo botón. No se modifica el catálogo ni el ERP. No uses simultáneamente otra publicación de Studio.</p><p id="jimportBulkStatus" role="status" aria-live="polite" style="color:white"></p><section id="jimportBulkTrackingPanel" hidden style="margin:14px 0;padding:14px;background:#f6f8fa;color:#17243a;border-radius:12px"><h3 style="margin:0 0 8px;color:#17243a">Control por producto y red</h3><p id="jimportBulkTrackingSummary" style="color:#17243a;font-size:13px"></p><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><input id="jimportBulkTrackingSearch" type="search" placeholder="Buscar producto" style="max-width:260px;color:#17243a"><select id="jimportBulkTrackingFilter" style="color:#17243a"><option value="all">Todos</option><option value="pending">Pendientes</option><option value="published">Publicados</option><option value="missing">No encontrados</option><option value="review">Por verificar</option></select></div><div style="max-height:380px;overflow:auto;margin-top:10px"><table style="width:100%;border-collapse:collapse;color:#17243a"><thead><tr><th style="text-align:left;padding:6px">Producto</th><th style="text-align:left;padding:6px">Facebook</th><th style="text-align:left;padding:6px">Instagram</th></tr></thead><tbody id="jimportBulkTrackingRows"></tbody></table></div><p id="jimportBulkTrackingNote" style="font-size:12px;color:#475569"></p></section><progress id="jimportBulkProgress" value="0" max="1" style="width:100%;height:18px;accent-color:#92ffdb" hidden></progress><details id="jimportBulkDetails" hidden style="margin-top:12px"><summary style="cursor:pointer">Resultados por producto y red</summary><div id="jimportBulkLog" style="max-height:320px;overflow:auto;margin-top:7px"></div></details></div>';
d.prepend(section);
const $=id=>document.getElementById(id),db=()=>window.JIMPORT_ADMIN_CLIENT,networks=['Facebook','Instagram'],bucket='jimport-ai-campaigns';
const status=$('jimportBulkStatus'),bar=$('jimportBulkProgress'),log=$('jimportBulkLog');
let busy=false,stopped=false,trackingData=null,canRelease=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const say=t=>{status.textContent=t;};
function add(t){const e=document.createElement('div');e.textContent=t;e.style.cssText='padding:6px 0;border-bottom:1px solid #52657b;color:white;font-size:13px;white-space:pre-wrap';log.append(e);log.scrollTop=log.scrollHeight;$('jimportBulkDetails').hidden=false;}
function lock(on,live){busy=on;$('jimportBulkPublish').disabled=on;$('jimportBulkCheck').disabled=on;$('jimportBulkStop').disabled=!on||!live;$('jimportBulkTrack').disabled=on;$('jimportBulkRelease').disabled=on||!canRelease;}
window.addEventListener('beforeunload',ev=>{if(busy){ev.preventDefault();ev.returnValue='';}});
async function auth(){if(!db())throw Error('Inicia sesión en el administrador.');const x=await db().auth.getSession();if(!x.data.session)throw Error('Inicia sesión.');return {'Content-Type':'application/json',Authorization:'Bearer '+x.data.session.access_token};}
async function api(body){const r=await fetch('/api/marketing-ai',{method:'POST',headers:await auth(),body:JSON.stringify(body),signal:AbortSignal.timeout(80000)});const data=await r.json().catch(()=>({}));if(!r.ok){const e=Error(data.error||'Meta devolvió HTTP '+r.status);e.uncertain=data.uncertain===true||r.status===409||r.status>=500&&!data.retryable;throw e;}return data;}
async function all(table,columns,sort){let out=[];for(let start=0;;start+=500){let q=db().from(table).select(columns);for(const col of sort)q=q.order(col);const {data,error}=await q.range(start,start+499);if(error)throw Error('No se pudo consultar '+table+': '+error.message);out.push(...data);if(data.length<500)return out;}}
function parseCSV(s){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';}else field+=c;}if(field||row.length){row.push(field);rows.push(row);}const keys=rows.shift()||[];if(keys[0])keys[0]=keys[0].replace(/^\uFEFF/,'');return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]||''])));}
const hex=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
const jobId=async(id,part)=>(await hex(new TextEncoder().encode('jimport:catalog-social-ai-v2:'+id.toLowerCase()+':'+part))).slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
function safePhoto(v){if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v.trim(),location.origin);if(u.protocol==='http:')u.protocol='https:';if(u.protocol!=='https:'||u.username||u.password)return '';return u.href;}catch{return '';}}
function photoList(p,row){return [...new Set([row?.image_url,...(Array.isArray(row?.gallery_images)?row.gallery_images:[]),p.image_link,...String(p.additional_image_link||'').split(',')].map(safePhoto).filter(Boolean))];}
const parts=photos=>Array.from({length:Math.ceil(photos.length/10)},(_,i)=>photos.slice(i*10,i*10+10));
function textOnly(value){const parser=new DOMParser(),doc=parser.parseFromString(String(value||''),'text/html');return (doc.body.textContent||'').replace(/\s+/g,' ').trim();}
async function imageBlob(url){
 let src;
 try{const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();src=await r.blob();if(!src.type.startsWith('image/')||src.size>20*1024*1024)throw Error();}catch{
  const r=await fetch('/api/jimport-flyer-ai',{method:'POST',headers:await auth(),body:JSON.stringify({action:'photo',url}),signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Error('No se pudo obtener una de las fotos: '+new URL(url).hostname);src=await r.blob();
 }
 const object=URL.createObjectURL(src);try{
  const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Fotografía ilegible'));i.src=object;});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Fotografía vacía');
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1080,1350);
  const s=Math.min(1080/img.naturalWidth,1350/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;ctx.imageSmoothingQuality='high';ctx.drawImage(img,(1080-w)/2,(1350-h)/2,w,h);
  for(const quality of [.86,.77,.65,.55]){const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',quality));if(blob&&blob.size<=850000)return blob;}
  throw Error('Fotografía demasiado pesada.');
 }finally{URL.revokeObjectURL(object);}
}
async function preparePhoto(productId,url){
 const blob=await imageBlob(url),hash=await hex(await blob.arrayBuffer()),path='bulk-social-v1/'+productId+'/'+hash+'.jpg';const storage=db().storage.from(bucket);
 const {error}=await storage.upload(path,blob,{contentType:'image/jpeg',upsert:true,cacheControl:'3600'});if(error)throw Error('No se pudo guardar foto: '+error.message);
 return {type:'image',url:storage.getPublicUrl(path).data.publicUrl};
}
async function catalog(){
 const [feed,raw,logs]=await Promise.all([fetch('/api/meta-catalog.csv',{cache:'no-store'}),all('products','id,active,image_url,gallery_images',['id']),all('jimport_marketing_posts','job,platform,status,external_id',['job','platform'])]);
 if(!feed.ok)throw Error('El catálogo público no responde.');
 const active=new Map(raw.filter(x=>x.active!==false).map(x=>[x.id,x]));const logsMap=new Map(logs.filter(x=>x.external_id||['published','pending','uncertain'].includes(x.status)).map(x=>[x.job+'|'+x.platform,x]));
 const seen=new Set(),products=[];for(const p of parseCSV(await feed.text())){
  if(!active.has(p.id)||seen.has(p.id)||!p.title||!/^\d+\.\d{2} USD$/.test(p.price))continue;
  const photos=photoList(p,active.get(p.id));if(!photos.length)continue;seen.add(p.id);
  const groups=parts(photos),tasks=[];for(let i=0;i<groups.length;i++){const job=await jobId(p.id,i);tasks.push({part:i,job,photos:groups[i],pending:networks.filter(n=>!logsMap.has(job+'|'+n))});}
  products.push({...p,photos,tasks});
 }
 return {products,excluded:raw.filter(x=>x.active!==false).length-products.length};
}
async function send(p,task,channel,media){let reply=await api({action:'catalog-bulk-publish',platform:channel,productId:p.id,part:task.part,parts:p.tasks.length,generation:'ai-v2',job:task.job,media});const deadline=Date.now()+8*60*1000;
 while(reply.processing){if(Date.now()>deadline)throw Error('Meta aún procesa este envío. Revisa el historial de la red antes de reintentar.');await sleep(5000);reply=await api({action:'instagram-continue',job:task.job,ticket:reply.ticket});}
 if(reply.skipped)return reply;if(!reply.id)throw Error('Meta no devolvió el ID del envío. Verifica antes de repetir.');
 if(reply.logged!==true)throw Error('Meta confirmó el ID '+reply.id+', pero no se confirmó el historial; verifica antes de repetir.');
 return reply;
}
async function run(live){if(busy)return;stopped=false;lock(true,live);log.replaceChildren();$('jimportBulkDetails').hidden=true;bar.hidden=true;try{
 say('Comprobando la conexión, el catálogo actual y los envíos anteriores…');
 const role=await db()?.rpc('jimport_is_admin');if(!role||role.error||role.data!==true)throw Error('Acceso exclusivo del administrador.');
 const [{networks:connected,aiConfigured},data]=await Promise.all([api({action:'catalog-bulk-status'}),catalog()]);
 for(const n of networks){const x=connected[n];add(n+': '+(x?.ready?x.name+(n==='Instagram'?' · cupo disponible '+x.remaining:''):'Pendiente · '+(x?.message||'No conectado')));}
 const total=data.products.reduce((a,p)=>a+p.tasks.reduce((n,t)=>n+t.pending.length,0),0);
 const photoCount=data.products.reduce((a,p)=>a+p.photos.length,0);const previousCount=data.products.reduce((a,p)=>a+p.tasks.reduce((n,t)=>n+2-t.pending.length,0),0);if(previousCount)add(previousCount+' envíos de esta campaña IA ya registrados o en revisión no se repetirán.');say(data.products.length+' productos públicos · '+photoCount+' fotos · '+total+' envíos pendientes. '+data.excluded+' fichas activas no incluidas en el catálogo público válido.');
 if(!live){const example=data.products.find(p=>p.tasks.some(t=>t.pending.length))||data.products[0];if(example){say('Generando ejemplo con IA (no se publicará).');const {results}=await api({action:'catalog-bulk-captions',productIds:[example.id]});const preview=results?.[example.id];if(!preview?.body)throw Error(preview?.error||'La IA no devolvió el ejemplo.');add('VISTA PREVIA · '+example.title+'\n\n'+preview.body+'\n\n━━━━━━━━━━━━━━\n📲 WhatsApp: 0992649832\n💬 Escríbenos: https://wa.me/593992649832\n🌐 Nuestra tienda online:\nhttps://jimport-web.vercel.app/\n🛒 Ver ficha del producto:\nhttps://jimport-web.vercel.app/?producto='+example.id+'\n\n#JIMPORT #TecnologiaEcuador #Latacunga');$('jimportBulkDetails').open=true;say('Vista previa lista · '+data.products.length+' productos · '+total+' envíos pendientes de la nueva campaña. No se publicó nada.');}return;}
 const enabled=new Set(networks.filter(n=>connected[n]?.ready&&(n!=='Instagram'||connected[n].remaining>0)));
 if(!enabled.size){add('No se inició ninguna publicación. Conecta Meta o espera el restablecimiento del cupo.');return;}
 if(!aiConfigured)add('La clave Gemini no está disponible; solo podrán usarse textos IA ya guardados.');
 let quota=connected.Instagram?.remaining??0,done=0,sent=0,skipped=0,errors=0;const generated=new Map();bar.max=Math.max(1,total);bar.value=0;bar.hidden=false;
 for(let pi=0;pi<data.products.length;pi++){
  const p=data.products[pi];if(stopped||!enabled.size)break;
  const todo=p.tasks.filter(t=>t.pending.some(n=>enabled.has(n)));if(!todo.length)continue;
  if(!generated.has(p.id)){
   const ids=data.products.slice(pi).filter(x=>!generated.has(x.id)&&x.tasks.some(t=>t.pending.some(n=>enabled.has(n)))).slice(0,6).map(x=>x.id);
   say('Generando descripciones IA de '+ids.length+' productos · sin precios…');
   try{const {results}=await api({action:'catalog-bulk-captions',productIds:ids});for(const id of ids)generated.set(id,results?.[id]||{error:'No hay descripción válida.'});}
   catch(e){errors++;add('IA pausada: '+e.message+' Los envíos pendientes se conservan.');break;}
  }
  const ai=generated.get(p.id);if(!ai?.body){errors++;add(p.title+' · Pendiente: '+(ai?.error||'No hay descripción IA válida.'));continue;}
  say('Preparando '+p.title+' · '+p.photos.length+' fotos · descripción IA lista. '+sent+' publicaciones confirmadas.');
  const prepared=new Map();try{
   for(const task of todo){const media=[];for(const url of task.photos){if(stopped)break;media.push(await preparePhoto(p.id,url));}if(stopped)break;prepared.set(task.part,media);}
  }catch(e){errors++;add(p.title+' · No publicado: '+e.message+' (no se descartan fotos de forma silenciosa).');done+=todo.reduce((a,t)=>a+t.pending.filter(n=>enabled.has(n)).length,0);bar.value=done;continue;}
  if(stopped)break;
  for(const task of todo)for(const n of task.pending){
   if(stopped||!enabled.has(n))continue;
   if(n==='Instagram'&&quota<=0){enabled.delete(n);add('Instagram: cupo alcanzado. El resto queda pendiente.');continue;}
   say('Publicando '+p.title+' · '+n+' · '+(task.part+1)+'/'+p.tasks.length+' · '+sent+' confirmados.');
   try{const result=await send(p,task,n,prepared.get(task.part));if(result.skipped){skipped++;add(p.title+' · '+n+' · Omitido: '+result.reason);}else{sent++;if(n==='Instagram'){quota--;if(quota<=0){enabled.delete(n);add('Instagram: cupo alcanzado. Los demás envíos quedan pendientes.');}}add(p.title+' · '+n+' · Publicado: '+result.id+' ('+task.photos.length+' fotos)');}}
   catch(e){errors++;enabled.delete(n);add(p.title+' · '+n+' · Pausado: '+e.message+' Comprueba Meta antes de reanudar.');}
   done++;bar.value=done;await sleep(1000);
  }
 }
 say((stopped?'Envío detenido. ':'Proceso terminado o pausado. ')+sent+' publicaciones confirmadas · '+skipped+' omitidas · '+errors+' incidencias · '+Math.max(0,total-sent-skipped)+' envíos pendientes. Vuelve a pulsar para continuar sin repetir los registrados.');
 }catch(e){say('No se pudo completar: '+e.message);add(e.message);}finally{lock(false,false);}};
const stateLabels={pending:'Pendiente',published:'Publicado',missing:'No encontrado',review:'Por verificar',unverified:'Lectura incompleta'};
const stateColors={pending:'#854d0e',published:'#166534',missing:'#9f1239',review:'#92400e',unverified:'#475569'};
function renderTracker(){
 if(!trackingData)return;const {data,result}=trackingData,query=$('jimportBulkTrackingSearch').value.toLowerCase().trim(),filter=$('jimportBulkTrackingFilter').value,tbody=$('jimportBulkTrackingRows');tbody.replaceChildren();
 const grouped=new Map();
 for(const e of result.entries){const list=grouped.get(e.productId)||[];list.push(e);grouped.set(e.productId,list);}
 for(const p of data.products){
  const entries=grouped.get(p.id)||[];if(query&&!p.title.toLowerCase().includes(query))continue;
  if(filter!=='all'&&!entries.some(e=>e.state===filter||filter==='review'&&e.state==='unverified'))continue;
  const tr=document.createElement('tr'),name=document.createElement('td');name.textContent=p.title;name.style.cssText='padding:7px;border-bottom:1px solid #d5dce5';tr.append(name);
  for(const channel of networks){const td=document.createElement('td');td.style.cssText='padding:7px;border-bottom:1px solid #d5dce5;font-size:12px';
   const rows=entries.filter(x=>x.platform===channel);
   for(const state of Object.keys(stateLabels)){const count=rows.filter(x=>x.state===state).length;if(!count)continue;const el=document.createElement('div');el.textContent=stateLabels[state]+(rows.length>1?' ('+count+'/'+rows.length+')':'');el.style.cssText='color:'+stateColors[state]+';font-weight:600';td.append(el);}
   tr.append(td);
  }tbody.append(tr);
 }
}
async function track(release=false){
 if(busy)return;
 if(release&&!confirm('¿Habilitar nuevamente solo las publicaciones que ya no aparecen en Meta? Confirma que las eliminaste. No se borrará nada de Facebook o Instagram.'))return;
 lock(true,false);bar.hidden=true;try{
  say(release?'Verificando otra vez las publicaciones eliminadas antes de habilitarlas…':'Consultando el estado real de Facebook e Instagram…');
  const data=await catalog();if(!data.products.length){say('No hay productos válidos.');return;}
  const tasks=data.products.flatMap(p=>p.tasks.map(t=>({productId:p.id,part:t.part})));
  const result=await api({action:'catalog-bulk-track',tasks,releaseMissing:release});
  trackingData={data,result};canRelease=result.entries.some(e=>e.state==='missing');
  $('jimportBulkTrackingPanel').hidden=false;
  const summary=networks.map(n=>{const list=result.entries.filter(e=>e.platform===n);return n+': '+list.filter(e=>e.state==='published').length+' publicados · '+list.filter(e=>e.state==='pending').length+' pendientes · '+list.filter(e=>e.state==='missing').length+' no encontrados · '+list.filter(e=>['review','unverified'].includes(e.state)).length+' por verificar';}).join(' | ');
  $('jimportBulkTrackingSummary').textContent=summary+' (conteo de publicaciones, no de productos).';
  $('jimportBulkTrackingNote').textContent='Actualizado '+new Date().toLocaleString('es-EC')+'. '+Object.entries(result.messages||{}).map(([n,m])=>n+': '+m).join(' · ')+' Las publicaciones recientes o con resultado incierto no se habilitan automáticamente. Las anteriores campañas se conservan.';
  renderTracker();const released=Object.values(result.released||{}).reduce((a,b)=>a+b,0);
  say(release?released+' publicaciones verificadas quedaron pendientes. Pulsa Publicar todo con IA / continuar pendientes.':'Control actualizado. Los envíos existentes se conservan. Si eliminaste los no encontrados, puedes habilitarlos nuevamente.');
 }catch(e){canRelease=false;say('No se completó la verificación: '+e.message);}finally{lock(false,false);}
}
$('jimportBulkTrack').onclick=()=>track(false);
$('jimportBulkRelease').onclick=()=>track(true);
$('jimportBulkTrackingSearch').oninput=renderTracker;
$('jimportBulkTrackingFilter').onchange=renderTracker;
$('jimportBulkPublish').onclick=()=>{canRelease=false;$('jimportBulkTrackingPanel').hidden=true;run(true);};$('jimportBulkCheck').onclick=()=>run(false);$('jimportBulkStop').onclick=()=>{stopped=true;$('jimportBulkStop').disabled=true;say('Se detendrá al terminar el envío actual…');};
})();
