(()=>{
'use strict';
const d=document.getElementById('dashboard');if(!d||document.getElementById('jimportSocialStudioLink'))return;
const section=document.createElement('section');section.id='jimportSocialStudioLink';section.className='panel';
section.innerHTML='<div style="padding:20px;border-radius:16px;background:linear-gradient(135deg,#132236,#253b53);color:white"><h2 style="color:white;margin:0 0 8px">Publicación masiva · Facebook e Instagram</h2><p style="color:white">Publica el catálogo de tu web: fotos principales y galerías, descripción, precio mostrado y enlace de cada producto. Publicaciones orgánicas, sin anuncios pagados.</p><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button type="button" id="jimportBulkPublish" style="padding:13px 18px;background:#92ffdb;color:#12352a;border:0;border-radius:8px;font-weight:800;cursor:pointer">Publicar todo el catálogo en Facebook e Instagram</button><button type="button" id="jimportBulkCheck" class="button button-outline">Comprobar sin publicar</button><button type="button" id="jimportBulkStop" class="button button-outline" disabled>Detener después del envío actual</button><a href="/social-studio.html" style="color:#92ffdb;text-decoration:underline">Abrir Social Studio / conectar Meta</a></div><p style="color:#d9e8ef;font-size:13px">Mantén esta página abierta. Se omiten los envíos anteriores registrados; si Meta alcanza su cupo, vuelve a pulsar cuando se restablezca. No se modifica el catálogo ni el ERP. No uses simultáneamente otra publicación de Studio.</p><p id="jimportBulkStatus" role="status" aria-live="polite" style="color:white"></p><progress id="jimportBulkProgress" value="0" max="1" style="width:100%;height:18px;accent-color:#92ffdb" hidden></progress><details id="jimportBulkDetails" hidden style="margin-top:12px"><summary style="cursor:pointer">Resultados por producto y red</summary><div id="jimportBulkLog" style="max-height:320px;overflow:auto;margin-top:7px"></div></details></div>';
d.prepend(section);
const $=id=>document.getElementById(id),db=()=>window.JIMPORT_ADMIN_CLIENT,networks=['Facebook','Instagram'],bucket='jimport-ai-campaigns';
const status=$('jimportBulkStatus'),bar=$('jimportBulkProgress'),log=$('jimportBulkLog');
let busy=false,stopped=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const say=t=>{status.textContent=t;};
function add(t){const e=document.createElement('div');e.textContent=t;e.style.cssText='padding:6px 0;border-bottom:1px solid #52657b;color:white;font-size:13px';log.append(e);log.scrollTop=log.scrollHeight;$('jimportBulkDetails').hidden=false;}
function lock(on,live){busy=on;$('jimportBulkPublish').disabled=on;$('jimportBulkCheck').disabled=on;$('jimportBulkStop').disabled=!on||!live;}
window.addEventListener('beforeunload',ev=>{if(busy){ev.preventDefault();ev.returnValue='';}});
async function auth(){if(!db())throw Error('Inicia sesión en el administrador.');const x=await db().auth.getSession();if(!x.data.session)throw Error('Inicia sesión.');return {'Content-Type':'application/json',Authorization:'Bearer '+x.data.session.access_token};}
async function api(body){const r=await fetch('/api/marketing-ai',{method:'POST',headers:await auth(),body:JSON.stringify(body),signal:AbortSignal.timeout(80000)});const data=await r.json().catch(()=>({}));if(!r.ok){const e=Error(data.error||'Meta devolvió HTTP '+r.status);e.uncertain=data.uncertain===true||r.status===409||r.status>=500&&!data.retryable;throw e;}return data;}
async function all(table,columns,sort){let out=[];for(let start=0;;start+=500){let q=db().from(table).select(columns);for(const col of sort)q=q.order(col);const {data,error}=await q.range(start,start+499);if(error)throw Error('No se pudo consultar '+table+': '+error.message);out.push(...data);if(data.length<500)return out;}}
function parseCSV(s){const rows=[];let row=[],field='',quoted=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';}else field+=c;}if(field||row.length){row.push(field);rows.push(row);}const keys=rows.shift()||[];if(keys[0])keys[0]=keys[0].replace(/^\uFEFF/,'');return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]||''])));}
const hex=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
const jobId=async(id,part)=>(await hex(new TextEncoder().encode('jimport:catalog-social-v1:'+id.toLowerCase()+':'+part))).slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
function safePhoto(v){if(typeof v!=='string'||!v.trim())return '';try{const u=new URL(v.trim(),location.origin);if(u.protocol==='http:')u.protocol='https:';if(u.protocol!=='https:'||u.username||u.password)return '';return u.href;}catch{return '';}}
function photoList(p,row){return [...new Set([row?.image_url,...(Array.isArray(row?.gallery_images)?row.gallery_images:[]),p.image_link,...String(p.additional_image_link||'').split(',')].map(safePhoto).filter(Boolean))];}
const parts=photos=>Array.from({length:Math.ceil(photos.length/10)},(_,i)=>photos.slice(i*10,i*10+10));
function textOnly(value){const parser=new DOMParser(),doc=parser.parseFromString(String(value||''),'text/html');return (doc.body.textContent||'').replace(/\s+/g,' ').trim();}
function caption(p,part,count){const link='https://jimport-web.vercel.app/?producto='+encodeURIComponent(p.id),title=textOnly(p.title),price=p.availability==='in stock'?'Precio web: $'+p.price.replace(' USD',''):'Consulta disponibilidad y precio actual en nuestra web.';const footer='\n\n'+price+'\nSomos de Latacunga, Ecuador. Realizamos envíos.\nVer producto y ficha completa: '+link+'\nEn Instagram: enlace de la tienda en el perfil.';const prefix=title+(count>1?' · Fotos '+(part+1)+' de '+count:'')+'\n\n';const description=textOnly(p.description);const limit=Math.max(0,2200-prefix.length-footer.length-1);return prefix+description.slice(0,limit)+(description.length>limit?'…':'')+footer;}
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
function previous(rows,logs,channel){const prefix=channel.toLowerCase();return rows.some(x=>x[prefix+'_post_id']||['published','uncertain','publishing','review'].includes(x[prefix+'_status'])||(x.id&&logs.has(x.id+'|'+channel)));}
async function catalog(){
 const [feed,raw,prior,legacy,logs]=await Promise.all([fetch('/api/meta-catalog.csv',{cache:'no-store'}),all('products','id,active,image_url,gallery_images',['id']),all('jimport_ai_campaigns','id,product_id,facebook_status,instagram_status,facebook_post_id,instagram_post_id',['id']),all('jimport_social_queue','product_id,facebook_status,instagram_status,facebook_post_id,instagram_post_id',['product_id']),all('jimport_marketing_posts','job,platform,status,external_id',['job','platform'])]);
 if(!feed.ok)throw Error('El catálogo público no responde.');
 const active=new Map(raw.filter(x=>x.active!==false).map(x=>[x.id,x]));const logsMap=new Map(logs.filter(x=>x.external_id||['published','pending','uncertain'].includes(x.status)).map(x=>[x.job+'|'+x.platform,x]));const rows=new Map();
 for(const row of [...prior,...legacy]){const list=rows.get(row.product_id)||[];list.push(row);rows.set(row.product_id,list);}
 const seen=new Set(),products=[];for(const p of parseCSV(await feed.text())){
  if(!active.has(p.id)||seen.has(p.id)||!p.title||!/^\d+\.\d{2} USD$/.test(p.price))continue;
  const photos=photoList(p,active.get(p.id));if(!photos.length)continue;seen.add(p.id);
  const groups=parts(photos),tasks=[];for(let i=0;i<groups.length;i++){const job=await jobId(p.id,i);tasks.push({part:i,job,photos:groups[i],pending:networks.filter(n=>!previous(rows.get(p.id)||[],logsMap,n)&&!logsMap.has(job+'|'+n))});}
  products.push({...p,photos,tasks});
 }
 return {products,excluded:raw.filter(x=>x.active!==false).length-products.length};
}
async function send(p,task,channel,media){let reply=await api({action:'catalog-bulk-publish',platform:channel,productId:p.id,part:task.part,job:task.job,caption:caption(p,task.part,p.tasks.length),media});const deadline=Date.now()+8*60*1000;
 while(reply.processing){if(Date.now()>deadline)throw Error('Meta aún procesa este envío. Revisa el historial de la red antes de reintentar.');await sleep(5000);reply=await api({action:'instagram-continue',job:task.job,ticket:reply.ticket});}
 if(reply.skipped)return reply;if(!reply.id)throw Error('Meta no devolvió el ID del envío. Verifica antes de repetir.');
 if(reply.logged!==true)throw Error('Meta confirmó el ID '+reply.id+', pero no se confirmó el historial; verifica antes de repetir.');
 return reply;
}
async function run(live){if(busy)return;stopped=false;lock(true,live);log.replaceChildren();$('jimportBulkDetails').hidden=true;bar.hidden=true;try{
 say('Comprobando la conexión, el catálogo actual y los envíos anteriores…');
 const role=await db()?.rpc('jimport_is_admin');if(!role||role.error||role.data!==true)throw Error('Acceso exclusivo del administrador.');
 const [{networks:connected},data]=await Promise.all([api({action:'catalog-bulk-status'}),catalog()]);
 for(const n of networks){const x=connected[n];add(n+': '+(x?.ready?x.name+(n==='Instagram'?' · cupo disponible '+x.remaining:''):'Pendiente · '+(x?.message||'No conectado')));}
 const total=data.products.reduce((a,p)=>a+p.tasks.reduce((n,t)=>n+t.pending.length,0),0);
 const photoCount=data.products.reduce((a,p)=>a+p.photos.length,0);const previousCount=data.products.reduce((a,p)=>a+p.tasks.reduce((n,t)=>n+2-t.pending.length,0),0);if(previousCount)add(previousCount+' envíos ya registrados o en revisión no se repetirán.');say(data.products.length+' productos públicos · '+photoCount+' fotos · '+total+' envíos pendientes. '+data.excluded+' fichas activas no incluidas en el catálogo público válido.');
 if(!live)return;
 const enabled=new Set(networks.filter(n=>connected[n]?.ready&&(n!=='Instagram'||connected[n].remaining>0)));
 if(!enabled.size){add('No se inició ninguna publicación. Conecta Meta o espera el restablecimiento del cupo.');return;}
 let quota=connected.Instagram?.remaining??0,done=0,sent=0,skipped=0,errors=0;bar.max=Math.max(1,total);bar.value=0;bar.hidden=false;
 for(const p of data.products){
  if(stopped||!enabled.size)break;
  const todo=p.tasks.filter(t=>t.pending.some(n=>enabled.has(n)));if(!todo.length)continue;
  say('Preparando '+p.title+' · '+p.photos.length+' fotos. '+sent+' publicaciones confirmadas.');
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
$('jimportBulkPublish').onclick=()=>run(true);$('jimportBulkCheck').onclick=()=>run(false);$('jimportBulkStop').onclick=()=>{stopped=true;$('jimportBulkStop').disabled=true;say('Se detendrá al terminar el envío actual…');};
})();
