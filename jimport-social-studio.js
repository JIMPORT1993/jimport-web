(async()=>{
'use strict';
const $=id=>document.getElementById(id), $status=$('status'), cfg=window.JIMPORT_CONFIG;
if(!cfg||!window.supabase){$status.textContent='No se cargó la configuración del sitio.';return;}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let products=[], current=null, theme='editorial', custom=null, seq=0, ready=false, busy=false, generating=false, aiBg=null, aiSeq=0, realPhoto=null;
const themes={editorial:{bg:'#101727',end:'#263e59',accent:'#a9d6f5',paper:'#f3f6fa',ink:'#122138'},neon:{bg:'#0b1027',end:'#123d46',accent:'#80ffda',paper:'#effdf8',ink:'#0b292c'},lux:{bg:'#211816',end:'#423023',accent:'#efcc86',paper:'#fff8eb',ink:'#342315'}};
function parseCSV(text){let all=[],row=[],s='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(Boolean))all.push(row);row=[];s='';}else s+=c;}if(s||row.length){row.push(s);all.push(row);}const h=all.shift()||[];if(h[0])h[0]=h[0].replace(/^\uFEFF/,'');return all.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function controls(){ $('approve').disabled=!ready||busy||generating; $('download').disabled=!ready||busy||generating; $('generateAI').disabled=!current||generating||busy; $('removeAI').disabled=!aiBg||generating||busy; }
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
function fit(s,w,start,min=22,weight=700){for(let n=start;n>=min;n-=2){ctx.font=weight+' '+n+'px system-ui';if(ctx.measureText(s).width<=w)return n;}return min;}
function line(s,x,y,w,size,color,weight=700){fit(s,w,size,20,weight);ctx.fillStyle=color;ctx.fillText(s,x,y,w);}
function wrap(s,w,size){let a=[],part='';ctx.font='800 '+size+'px system-ui';for(const word of s.split(/\s+/)){let next=(part+' '+word).trim();if(ctx.measureText(next).width>w&&part){a.push(part);part=word;}else part=next;}if(part)a.push(part);return a;}
function contain(i,x,y,w,h){let k=Math.min(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*k,ih=i.naturalHeight*k;ctx.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
function cover(i,x,y,w,h){const k=Math.max(w/i.naturalWidth,h/i.naturalHeight),iw=i.naturalWidth*k,ih=i.naturalHeight*k;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore();}
function discardAI(){aiSeq++;if(aiBg)URL.revokeObjectURL(aiBg);aiBg=null;generating=false;}
async function render(){const id=++seq;ready=false;controls();$('imageState').textContent='Preparando vista previa…';if(!current){ctx.clearRect(0,0,1080,1350);$('imageState').textContent='Selecciona un producto.';return;}const p=current,t=themes[theme];
try{
 const pic=await productPhoto(custom||realPhoto||$('photo').value);const backdrop=aiBg&&!custom?await img(aiBg):null;if(id!==seq)return;
 ctx.fillStyle=t.bg;ctx.fillRect(0,0,1080,1350);
 if(custom){contain(pic,0,0,1080,1350);}
 else{
  const g=ctx.createLinearGradient(0,0,1080,1350);g.addColorStop(0,t.bg);g.addColorStop(1,t.end);ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350);if(backdrop){cover(backdrop,0,0,1080,1350);const shade=ctx.createLinearGradient(0,0,0,1350);shade.addColorStop(0,'rgba(5,9,18,.83)');shade.addColorStop(.30,'rgba(5,9,18,.06)');shade.addColorStop(.60,'rgba(5,9,18,.15)');shade.addColorStop(.70,'rgba(5,9,18,.85)');shade.addColorStop(1,'rgba(5,9,18,.97)');ctx.fillStyle=shade;ctx.fillRect(0,0,1080,1350);}
  ctx.strokeStyle=t.accent;ctx.globalAlpha=.18;ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(1010,290,140+i*55,200+i*55,-.5,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
  rect(60,60,70,7,4,t.accent);line('JIMPORT',60,112,700,48,'#ffffff',850);line('TECNOLOGÍA PREMIUM',62,148,680,22,t.accent,650);line('ECUADOR',875,112,145,23,t.accent);
  if(backdrop){ctx.save();ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=45;rect(110,205,860,635,36,'#f4f6f8');ctx.restore();}else rect(60,184,960,675,35,t.paper);ctx.fillStyle=t.ink;ctx.globalAlpha=.07;ctx.beginPath();ctx.ellipse(540,794,300,30,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  if(backdrop)contain(pic,140,230,800,570);else contain(pic,100,219,880,570);
  const h=$('headline').value.trim()||'Descubre tecnología premium';line(h.toUpperCase(),80,898,920,29,t.accent,750);
  const title=p.title;let sz=56,ln;for(;sz>=24;sz-=2){ln=wrap(title,920,sz);if(ln.length<=3&&ln.every(l=>ctx.measureText(l).width<=920))break;}ln.slice(0,3).forEach((l,j)=>line(l,80,958+j*(sz+5),920,sz,'#ffffff',800));
  const price=$('price').checked?'$'+p.price.replace(' USD',''):'Descúbrelo online';line(price,80,1172,570,80,'#ffffff',850);
  rect(700,1100,320,84,16,t.accent);line('VER CATÁLOGO',722,1153,280,27,t.ink,800);
  ctx.strokeStyle=t.accent;ctx.globalAlpha=.4;ctx.beginPath();ctx.moveTo(80,1210);ctx.lineTo(1000,1210);ctx.stroke();ctx.globalAlpha=1;
  line('jimport-web.vercel.app',80,1270,820,32,'#fff',650);
  line('Consulta stock y precio actual',80,1305,820,23,t.accent,500);
 }
 ready=true;$('imageState').textContent=custom?'Flyer importado · revisa el contenido antes de aprobar':backdrop?'Flyer IA + fotografía real · listo para revisar.':'Diseño listo para revisar y aprobar.';
}catch(e){if(id===seq)$('imageState').textContent=e.message;}finally{if(id===seq)controls();}
}
function clearCustom(){if(custom)URL.revokeObjectURL(custom);custom=null;$('upload').value='';}
function choose(){discardAI();clearCustom();clearRealPhoto();current=products.find(p=>p.id===$('product').value)||null;$('photo').replaceChildren();if(current){const urls=[...new Set([current.image_link,...(current.additional_image_link||'').split(',')].filter(u=>u.startsWith('https://')))];$('photo').replaceChildren(...urls.map((u,i)=>new Option('Foto '+(i+1),u)));$('caption').value=('✦ '+current.title+'\n'+(current.description||'').slice(0,240)+'\n'+($('price').checked?'Precio al publicar: '+current.price+'\n':'')+'Consulta precio y stock en '+current.link+'\n#JIMPORT #TecnologíaPremium #Ecuador').slice(0,2200);}else $('caption').value='';render();}
function populate(){const prev=$('product').value,list=products.filter(p=>norm(p.title+' '+p.brand+' '+p.product_type).includes(norm($('search').value)));$('product').replaceChildren(...list.map(p=>new Option(p.title+' · '+p.price,p.id)));if(list.some(p=>p.id===prev))$('product').value=prev;choose();}
const jpeg=()=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo exportar la imagen.')),'image/jpeg',.94));
async function history(){const {data,error}=await db.from('jimport_social_queue').select('product_id,approved_at,approved_image_path,approved_price,facebook_status,instagram_status,last_error').order('approved_at',{ascending:false,nullsFirst:false}).limit(500);const box=$('history');box.replaceChildren();if(error){box.textContent='Actualización SQL pendiente: '+error.message;return;}let visible=0;for(const r of data||[]){if(!r.approved_at&&r.facebook_status==='pending'&&r.instagram_status==='pending')continue;visible++;const p=products.find(p=>p.id===r.product_id),e=document.createElement('div');e.className='row';if(r.approved_image_path){const photo=document.createElement('img');photo.className='thumb';photo.alt='Flyer guardado';photo.src=db.storage.from('jimport-social').getPublicUrl(r.approved_image_path).data.publicUrl;e.append(photo);}const info=document.createElement('div');info.className='grow';const name=document.createElement('strong');name.textContent=p?.title||r.product_id;const detail=document.createElement('small');let isPending=r.facebook_status==='pending'&&r.instagram_status==='pending';detail.textContent=isPending?(!p?'Sin disponibilidad: no saldrá':p.price!==r.approved_price?'Precio cambiado: requiere aprobar de nuevo':'Aprobado · pendiente de horario'):'Facebook: '+r.facebook_status+' · Instagram: '+r.instagram_status;info.append(name,detail);if(r.last_error){const er=document.createElement('small');er.textContent=r.last_error;info.append(er);}e.append(info);if(isPending){const b=document.createElement('button');b.textContent='Retirar aprobación';b.onclick=async()=>{b.disabled=true;const {error}=await db.rpc('jimport_studio_revoke',{p_id:r.product_id});if(error){$status.textContent=error.message;b.disabled=false;}else{await history();}};e.append(b);}box.append(e);}if(!visible)box.textContent='No hay productos aprobados todavía.';}
$('search').oninput=populate;$('product').onchange=choose;$('photo').onchange=()=>{clearCustom();clearRealPhoto();render();};$('headline').oninput=()=>{clearCustom();render();};$('price').onchange=()=>{if(!current)return;const cap=$('caption');cap.value=cap.value.replace(/^Precio al publicar: .*\n?/m,'');if($('price').checked)cap.value=(cap.value+'\nPrecio al publicar: '+current.price).slice(0,2200);clearCustom();render();};$('reset').onclick=()=>{discardAI();clearCustom();render();};document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));clearCustom();render();});
$('realPhoto').onchange=()=>{const f=$('realPhoto').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una fotografía JPG, PNG o WebP de hasta 20 MB.';return;}if(realPhoto)URL.revokeObjectURL(realPhoto);realPhoto=URL.createObjectURL(f);clearCustom();render();};
$('upload').onchange=()=>{const f=$('upload').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una imagen JPG, PNG o WebP de hasta 20 MB.';return;}discardAI();if(custom)URL.revokeObjectURL(custom);custom=URL.createObjectURL(f);render();};
$('prompt').onclick=async()=>{if(!current)return;const p=current;const prompt='Usa la foto REAL del producto que adjuntaré. Crea un flyer premium vertical 1080×1350 para JIMPORT Ecuador, estilo '+theme+', diseño editorial tecnológico, iluminación de estudio, jerarquía visual profesional, tipografía legible. Conserva exactamente el producto, modelo y marca, sin inventar accesorios ni especificaciones. Texto principal: '+p.title+'. '+($('price').checked?'Precio: '+p.price+'. ':'No muestres precio. ')+'Incluye JIMPORT · Tecnología Premium y jimport-web.vercel.app. No inventes descuentos ni datos. Prioriza el producto y deja márgenes amplios.';try{await navigator.clipboard.writeText(prompt);$status.textContent='Prompt copiado. Pégalo en ChatGPT junto a la foto real y sube aquí el flyer terminado.';}catch{$status.textContent=prompt;}};
$('download').onclick=async()=>{try{const url=URL.createObjectURL(await jpeg()),a=document.createElement('a');a.href=url;a.download='JIMPORT-flyer.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$status.textContent=e.message;}};
$('approve').onclick=async()=>{if(!ready||busy||generating||!current)return;const p=current,caption=$('caption').value.trim();if(!caption||caption.length>2200){$status.textContent='Escribe el texto de publicación (máximo 2200 caracteres).';return;}if(!confirm('¿Aprobar este diseño y texto para Facebook e Instagram? Se podrá publicar automáticamente.'))return;busy=true;controls();try{const blob=await jpeg();if(blob.size>8_388_608)throw Error('Imagen demasiado grande');const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join(''),path='approved/'+p.id+'/'+crypto.randomUUID()+'.jpg';const {error:up}=await db.storage.from('jimport-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up)throw up;const {error}=await db.rpc('jimport_studio_approve',{p_id:p.id,p_path:path,p_hash:hash,p_price:p.price,p_caption:caption});if(error)throw error;$status.textContent='Aprobado: '+p.title+'. No hace falta abrir Make.';await history();}catch(e){$status.textContent='No se aprobó: '+e.message;}finally{busy=false;controls();}};
async function aiAuth(){const {data}=await db.auth.getSession();if(!data.session?.access_token)throw Error('Inicia sesión en el administrador.');return {Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'};}
$('removeAI').onclick=()=>{discardAI();render();$('aiState').textContent='Fondo IA retirado.';};
$('generateAI').onclick=async()=>{
 if(!current||generating||busy)return;
 const request=++aiSeq;generating=true;controls();$('aiState').textContent='Generando una escena exclusiva… espera unos segundos.';
 try{
  const headers=await aiAuth();
  const r=await fetch('/api/jimport-flyer-ai',{method:'POST',headers,body:JSON.stringify({account:$('aiAccount').value.trim(),token:$('aiToken').value.trim(),style:$('aiStyle').value,model:$('aiModel').value,detail:$('aiDetail').value}),signal:AbortSignal.timeout(60000)});
  if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error||'No se pudo generar (HTTP '+r.status+').');}
  const b=await r.blob();if(!b.type.startsWith('image/'))throw Error('La respuesta no es una imagen.');
  if(request!==aiSeq)return;
  const url=URL.createObjectURL(b);try{await img(url);}catch(e){URL.revokeObjectURL(url);throw e;}
  if(request!==aiSeq){URL.revokeObjectURL(url);return;}
  if(aiBg)URL.revokeObjectURL(aiBg);aiBg=url;clearCustom();await render();$('aiState').textContent='Flyer generado. Puedes generar otra versión o aprobar esta.';
 }catch(e){if(request===aiSeq){$('aiState').textContent=e.message;$('aiSetup').open=true;}}
 finally{if(request===aiSeq){generating=false;controls();}}
};
async function checkAI(){try{const r=await fetch('/api/jimport-flyer-ai',{method:'POST',headers:await aiAuth(),body:JSON.stringify({action:'status'})});if(r.ok&&(await r.json()).configured){$('aiSetup').hidden=true;$('aiState').textContent='IA conectada. Elige un estilo y genera tu flyer.';}}catch{}}
$('refresh').onclick=history;
try{const {data,error}=await db.rpc('jimport_is_admin');if(error||!data)throw Error('Entra al administrador con tu cuenta.');$('studio').hidden=false;const r=await fetch('/api/meta-catalog.csv',{cache:'no-store'});if(!r.ok)throw Error('El catálogo aún no está disponible.');products=parseCSV(await r.text()).filter(p=>p.availability==='in stock'&&p.id&&p.image_link.startsWith('https://')&&/^[0-9]+[.][0-9]{2} USD$/.test(p.price));populate();checkAI();await history();$status.textContent=products.length+' productos disponibles · solo se publican los que apruebes.';}catch(e){$status.textContent=e.message;$('login').hidden=false;}
})();
