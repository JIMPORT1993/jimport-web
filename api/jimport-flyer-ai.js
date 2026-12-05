'use strict';
// Only authenticated JIMPORT administrators may request an image.
// The optional personal token is forwarded once, never persisted or logged.
const base='https://jzthabpvevvustttlreb.supabase.co';
const anon='sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const models={premium:'@cf/black-forest-labs/flux-2-klein-4b',fast:'@cf/black-forest-labs/flux-1-schnell'};
const styles={
 editorial:'Refined high-end tech editorial, midnight navy, brushed titanium, architectural shapes, soft rim lighting',
 neon:'Premium futuristic technology advertising, dark indigo, restrained electric cyan and emerald lighting, abstract light trails',
 lux:'Luxury technology campaign, deep charcoal and warm champagne highlights, textured dark stone, subtle gold reflections',
 minimal:'High-end contemporary studio, cool grey and slate, sculptural minimalist architecture and soft directional light',
 sport:'Energetic electronics campaign, graphite, vivid cobalt accents, restrained dynamic geometric lighting'
};
// Proxy limited to observed public catalogue image hosts. No arbitrary URLs or credentials.
const imageHosts=new Set(['m.media-amazon.com','cdn.shopify.com','static.wixstatic.com','http2.mlstatic.com','lavictoria.ec','www.lavictoria.ec','ugreen.lk','nanotech-market.com','maxxicomp.com','portatilshoprd.com','acp-tecnopolis.com','guletecnologia.com','online.challenger.sg','ugreen.com.co']);
function allowedPhoto(u){
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>2500)return false;
 if(u.hostname==='jimport-web.vercel.app')return u.pathname.startsWith('/assets/');
 if(u.hostname==='jzthabpvevvustttlreb.supabase.co')return /^\/storage\/v1\/(object|render\/image)\/public\//.test(u.pathname);
 return imageHosts.has(u.hostname);
}
async function photoProxy(b,res){
 try{
  let u=new URL(b.url);let r;
  for(let i=0;i<3;i++){
   if(!allowedPhoto(u))return res.status(400).json({error:'Origen de foto no admitido.'});
   r=await fetch(u,{redirect:'manual',headers:{Accept:'image/jpeg,image/png,image/webp,image/*'},signal:AbortSignal.timeout(10000)});
   if([301,302,303,307,308].includes(r.status)){u=new URL(r.headers.get('location'),u);continue;}
   break;
  }
  if(!r.ok)return res.status(502).json({error:'El servidor de la foto no respondió.'});
  const type=(r.headers.get('content-type')||'').split(';')[0];
  if(!['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(type))return res.status(502).json({error:'Formato de foto no admitido.'});
  const reader=r.body.getReader(),chunks=[];let total=0;
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>4e6){await reader.cancel();return res.status(413).json({error:'Foto demasiado grande.'});}chunks.push(Buffer.from(value));}
  const bytes=Buffer.concat(chunks);
  if(!bytes.length)return res.status(502).json({error:'Foto vacía.'});
  res.setHeader('Content-Type',type);res.setHeader('X-Content-Type-Options','nosniff');return res.status(200).send(bytes);
 }catch{return res.status(502).json({error:'No se pudo recuperar la foto.'});}
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'});
 const auth=req.headers.authorization;
 if(!/^Bearer [^\s]+$/.test(auth||''))return res.status(401).json({error:'Inicia sesión en JIMPORT.'});
 try{
  const check=await fetch(base+'/rest/v1/rpc/jimport_is_admin',{method:'POST',headers:{apikey:anon,Authorization:auth,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(8000)});
  if(!check.ok||await check.json()!==true)return res.status(403).json({error:'Solo administradores.'});
 }catch{return res.status(403).json({error:'No se pudo verificar el acceso.'});}
 const b=req.body||{};
 if(b.action==='photo')return photoProxy(b,res);
 if(b.action==='status')return res.json({configured:Boolean(process.env.CLOUDFLARE_ACCOUNT_ID&&process.env.CLOUDFLARE_AI_TOKEN)});
 const account=String(process.env.CLOUDFLARE_ACCOUNT_ID||b.account||'').trim();
 const token=String(process.env.CLOUDFLARE_AI_TOKEN||b.token||'').trim();
 if(!/^[a-f0-9]{32}$/i.test(account)||!/^[-_a-zA-Z0-9]{20,200}$/.test(token))return res.status(400).json({error:'Introduce Account ID y API Token de Workers AI.'});
 const model=Object.hasOwn(models,b.model)?b.model:'premium';
 const style=Object.hasOwn(styles,b.style)?styles[b.style]:styles.editorial;
 const detail=typeof b.detail==='string'?b.detail.trim().slice(0,350):'';
 const prompt=style+'. Commercial product photography background, portrait composition, elegant premium brand campaign. Empty central stage or abstract plinth for a real product photograph to be composited later. Quiet dark upper and lower margins suitable for typography. Strong visual focus, subtle cinematic atmosphere, photorealistic materials, sophisticated composition. Absolutely no objects, no electronics, no devices, no people, no text, no letters, no logos, no prices, no watermarks. '+(detail?'Creative direction: '+detail+'. ':'')+'Background only; no product or lettering.';
 try{
  let body,headers={Authorization:'Bearer '+token};
  if(model==='premium'){body=new FormData();body.set('prompt',prompt);body.set('width','1024');body.set('height','1280');}
  else{headers['Content-Type']='application/json';body=JSON.stringify({prompt,steps:8});}
  const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/'+models[model],{method:'POST',headers,body,signal:AbortSignal.timeout(45000)});
  if(!r.ok)return res.status(r.status===429?429:502).json({error:r.status===429?'Cuota o límite de IA alcanzado. Intenta mañana o consulta tu cuenta gratuita.':r.status===401||r.status===403?'Cloudflare rechazó la clave o los permisos de Workers AI.':'Cloudflare no pudo generar la imagen (HTTP '+r.status+'). No se solicitó otro modelo ni se publicó nada.'});
  const type=r.headers.get('content-type')||'';
  let bytes;
  if(type.startsWith('image/'))bytes=Buffer.from(await r.arrayBuffer());
  else{const result=await r.json();const image=result?.result?.image||result?.image;if(typeof image!=='string'||image.length>12e6)return res.status(502).json({error:'La IA no devolvió una imagen válida.'});bytes=Buffer.from(image.replace(/^data:image\/[^;]+;base64,/,''),'base64');}
  const mime=bytes[0]===255&&bytes[1]===216?'image/jpeg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':null;
  if(!mime||bytes.length>4e6)return res.status(502).json({error:'Formato o tamaño de imagen no admitido.'});
  res.setHeader('Content-Type',mime);return res.status(200).send(bytes);
 }catch{return res.status(502).json({error:'No se completó la generación. Conservamos tu diseño anterior; vuelve a intentar.'});}
};
