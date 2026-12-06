(async()=>{
'use strict';
const $=id=>document.getElementById(id), $status=$('status'), cfg=window.JIMPORT_CONFIG;
if(!cfg||!window.supabase){$status.textContent='No se cargó la configuración del sitio.';return;}
const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const canvas=$('canvas'),ctx=canvas.getContext('2d');
let products=[], current=null, theme='editorial', custom=null, seq=0, ready=false, busy=false, realPhoto=null;
const themes={editorial:{bg:'#ffffff',ink:'#101820',muted:'#59636b',accent:'#156a82',line:'#d8e0e4'},neon:{bg:'#17232e',ink:'#ffffff',muted:'#b9ccd7',accent:'#8de2df',line:'#45606e'},lux:{bg:'#efe8df',ink:'#292722',muted:'#67615b',accent:'#7d5e37',line:'#c8b9a6'}};
function parseCSV(text){let all=[],row=[],s='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(Boolean))all.push(row);row=[];s='';}else s+=c;}if(s||row.length){row.push(s);all.push(row);}const h=all.shift()||[];if(h[0])h[0]=h[0].replace(/^\uFEFF/,'');return all.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function controls(){ $('approve').disabled=!ready||busy; $('download').disabled=!ready||busy; $('reference').disabled=!current||busy; $('prompt').disabled=!current||busy; }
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
async function render(){syncPrompt();const id=++seq;ready=false;controls();$('imageState').textContent='Preparando vista previa…';if(!current){ctx.clearRect(0,0,1080,1350);$('imageState').textContent='Selecciona un producto.';return;}const p=current,t=themes[theme];
try{
 const pic=await productPhoto(custom||realPhoto||$('photo').value);if(id!==seq)return;
 ctx.fillStyle=t.bg;ctx.fillRect(0,0,1080,1350);
 if(custom){contain(pic,0,0,1080,1350);}
 else{
  // Editorial composition: no decorative bubbles, double frames or simulated buttons.
  line('JIMPORT',64,100,620,45,t.ink,800);line('ECUADOR  /  TECNOLOGÍA PREMIUM',64,154,950,24,t.muted,550);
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
 ready=true;$('imageState').textContent=custom?'Flyer importado · revisa antes de aprobar':'Ficha visual lista · foto real, sin deformación. El enlace compartible abre la ficha de tu web.';
}catch(e){if(id===seq)$('imageState').textContent=e.message;}finally{if(id===seq)controls();}
}
function shareURL(){return current?location.origin+'/api/social-product?id='+encodeURIComponent(current.id):'';}
function updateShare(){const a=$('openProduct');$('copyProduct').disabled=!current;$('shareFB').disabled=!current;a.hidden=!current;if(current)a.href=current.link;else a.removeAttribute('href');$('shareStatus').textContent='';}
$('copyProduct').onclick=async()=>{if(!current)return;try{await navigator.clipboard.writeText(shareURL());$('shareStatus').textContent='Enlace copiado. Pégalo en Facebook o en el sticker de enlace de una historia de Instagram.';}catch{$('shareStatus').textContent=shareURL();}};
$('shareFB').onclick=()=>{if(current)window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(shareURL()),'_blank','noopener,noreferrer');};
function clearCustom(){if(custom)URL.revokeObjectURL(custom);custom=null;$('upload').value='';}
function choose(){clearCustom();clearRealPhoto();current=products.find(p=>p.id===$('product').value)||null;$('photo').replaceChildren();if(current){const urls=[...new Set([current.image_link,...(current.additional_image_link||'').split(',')].filter(u=>u.startsWith('https://')))];$('photo').replaceChildren(...urls.map((u,i)=>new Option('Foto '+(i+1),u)));$('caption').value=(current.title+'\n'+($('price').checked?'Precio al publicar: '+current.price+'\n':'')+'Ver ficha, fotos y disponibilidad: '+shareURL()+'\n\n'+(current.description||'').replace(/\s+/g,' ').slice(0,240)+'\n#JIMPORT #TecnologíaPremium #Ecuador').slice(0,2200);}else $('caption').value='';updateShare();render();}
function populate(){const prev=$('product').value,list=products.filter(p=>norm(p.title+' '+p.brand+' '+p.product_type).includes(norm($('search').value)));$('product').replaceChildren(...list.map(p=>new Option(p.title+' · '+p.price,p.id)));if(list.some(p=>p.id===prev))$('product').value=prev;choose();}
const jpeg=()=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo exportar la imagen.')),'image/jpeg',.94));
async function history(){const {data,error}=await db.from('jimport_social_queue').select('product_id,approved_at,approved_image_path,approved_price,facebook_status,instagram_status,last_error').order('approved_at',{ascending:false,nullsFirst:false}).limit(500);const box=$('history');box.replaceChildren();if(error){box.textContent='Actualización SQL pendiente: '+error.message;return;}let visible=0;for(const r of data||[]){if(!r.approved_at&&r.facebook_status==='pending'&&r.instagram_status==='pending')continue;visible++;const p=products.find(p=>p.id===r.product_id),e=document.createElement('div');e.className='row';if(r.approved_image_path){const photo=document.createElement('img');photo.className='thumb';photo.alt='Flyer guardado';photo.src=db.storage.from('jimport-social').getPublicUrl(r.approved_image_path).data.publicUrl;e.append(photo);}const info=document.createElement('div');info.className='grow';const name=document.createElement('strong');name.textContent=p?.title||r.product_id;const detail=document.createElement('small');let isPending=r.facebook_status==='pending'&&r.instagram_status==='pending';detail.textContent=isPending?(!p?'Sin disponibilidad: no saldrá':p.price!==r.approved_price?'Precio cambiado: requiere aprobar de nuevo':'Aprobado · pendiente de horario'):'Facebook: '+r.facebook_status+' · Instagram: '+r.instagram_status;info.append(name,detail);if(r.last_error){const er=document.createElement('small');er.textContent=r.last_error;info.append(er);}e.append(info);if(isPending){const b=document.createElement('button');b.textContent='Retirar aprobación';b.onclick=async()=>{b.disabled=true;const {error}=await db.rpc('jimport_studio_revoke',{p_id:r.product_id});if(error){$status.textContent=error.message;b.disabled=false;}else{await history();}};e.append(b);}box.append(e);}if(!visible)box.textContent='No hay productos aprobados todavía.';}
$('search').oninput=populate;$('product').onchange=choose;$('photo').onchange=()=>{clearCustom();clearRealPhoto();render();};$('headline').oninput=()=>{clearCustom();render();};$('price').onchange=()=>{if(!current)return;const cap=$('caption');cap.value=cap.value.replace(/^Precio al publicar: .*\n?/m,'');if($('price').checked)cap.value=(cap.value+'\nPrecio al publicar: '+current.price).slice(0,2200);clearCustom();render();};$('reset').onclick=()=>{clearCustom();render();};document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.querySelectorAll('[data-theme]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));clearCustom();render();});
$('realPhoto').onchange=()=>{const f=$('realPhoto').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una fotografía JPG, PNG o WebP de hasta 20 MB.';return;}if(realPhoto)URL.revokeObjectURL(realPhoto);realPhoto=URL.createObjectURL(f);clearCustom();render();};
$('upload').onchange=()=>{const f=$('upload').files[0];if(!f)return;if(f.size>20e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){$status.textContent='Elige una imagen JPG, PNG o WebP de hasta 20 MB.';return;}if(custom)URL.revokeObjectURL(custom);custom=URL.createObjectURL(f);render();};
const art={editorial:'editorial tecnológico de alta gama, iluminación de estudio y titanio',neon:'cinematográfico tecnológico, luces cyan y azul eléctrico, contraste elegante',lux:'lujo sobrio, negro carbón y reflejos champán'};
function makePrompt(){if(!current)return '';const p=current;return ['Genera UNA IMAGEN final de publicidad para JIMPORT Ecuador, formato vertical 4:5 (1080 × 1350). Usa como referencia la fotografía real que adjunto.','Producto: '+p.title+'.', 'Dirección artística: '+art[theme]+'. '+$('aiDetail').value.trim(), 'Crea una composición publicitaria de alta gama, producto grande y protagonista, perfectamente integrado en el escenario; elimina el fondo blanco original sin alterar la forma, componentes, marca ni proporciones. Iluminación realista, composición elegante, texto con alto contraste y márgenes seguros. No uses marcos blancos ni miniaturas del producto.','Textos exactos: JIMPORT · TECNOLOGÍA PREMIUM; '+p.title+'; '+($('headline').value.trim()||'Tecnología que eleva tu día')+'; '+($('price').checked?'$'+p.price.replace(' USD','')+'; ':'sin precio; ')+'jimport-web.vercel.app.','No inventes especificaciones, descuentos, accesorios, datos ni marcas. Revisa ortografía y precio. Genera directamente el flyer completo, no solo un fondo ni una descripción.'].join('\n');}
function syncPrompt(){$('promptText').value=makePrompt();}
$('aiDetail').oninput=syncPrompt;
$('prompt').onclick=async()=>{syncPrompt();if(!current)return;try{await navigator.clipboard.writeText($('promptText').value);$('aiState').textContent='Instrucciones copiadas. Abre ChatGPT, pega y adjunta la foto.';}catch{$('promptText').focus();$('promptText').select();$('aiState').textContent='Selecciona y copia las instrucciones manualmente.';}};
$('reference').onclick=async()=>{if(!current)return;const p=current,source=realPhoto||$('photo').value;try{const i=await productPhoto(source);const c=document.createElement('canvas'),k=Math.min(1,1800/Math.max(i.naturalWidth,i.naturalHeight));c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);const blob=await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('No se pudo exportar la foto.')),'image/jpeg',.96));const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='JIMPORT-foto-'+p.id+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);$('aiState').textContent='Foto descargada. Adjunta este archivo en ChatGPT.';}catch(e){$('aiState').textContent=e.message;}};
$('download').onclick=async()=>{try{const url=URL.createObjectURL(await jpeg()),a=document.createElement('a');a.href=url;a.download='JIMPORT-flyer.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$status.textContent=e.message;}};
$('approve').onclick=async()=>{if(!ready||busy||!current)return;const p=current,caption=$('caption').value.trim();if(!caption||caption.length>2200){$status.textContent='Escribe el texto de publicación (máximo 2200 caracteres).';return;}if(!confirm('¿Aprobar este diseño y texto para Facebook e Instagram? Se podrá publicar automáticamente.'))return;busy=true;controls();try{const blob=await jpeg();if(blob.size>8_388_608)throw Error('Imagen demasiado grande');const bytes=await blob.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join(''),path='approved/'+p.id+'/'+crypto.randomUUID()+'.jpg';const {error:up}=await db.storage.from('jimport-social').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(up)throw up;const {error}=await db.rpc('jimport_studio_approve',{p_id:p.id,p_path:path,p_hash:hash,p_price:p.price,p_caption:caption});if(error)throw error;$status.textContent='Aprobado: '+p.title+'. No hace falta abrir Make.';await history();}catch(e){$status.textContent='No se aprobó: '+e.message;}finally{busy=false;controls();}};
async function aiAuth(){const {data}=await db.auth.getSession();if(!data.session?.access_token)throw Error('Inicia sesión en el administrador.');return {Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'};}
$('refresh').onclick=history;
try{const {data,error}=await db.rpc('jimport_is_admin');if(error||!data)throw Error('Entra al administrador con tu cuenta.');$('studio').hidden=false;const r=await fetch('/api/meta-catalog.csv',{cache:'no-store'});if(!r.ok)throw Error('El catálogo aún no está disponible.');products=parseCSV(await r.text()).filter(p=>p.availability==='in stock'&&p.id&&p.image_link.startsWith('https://')&&/^[0-9]+[.][0-9]{2} USD$/.test(p.price));populate();await history();$status.textContent=products.length+' productos disponibles · solo se publican los que apruebes.';}catch(e){$status.textContent=e.message;$('login').hidden=false;}
})();
