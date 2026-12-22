'use strict';
// Only authenticated JIMPORT administrators may request an image.
// Photo proxy only; no external AI service or credentials.
const base='https://jzthabpvevvustttlreb.supabase.co';
const anon='sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
// Proxy limited to observed public catalogue image hosts. No arbitrary URLs or credentials.
const imageHosts=new Set(['m.media-amazon.com','cdn.shopify.com','static.wixstatic.com','http2.mlstatic.com','lavictoria.ec','www.lavictoria.ec','ugreen.lk','nanotech-market.com','maxxicomp.com','portatilshoprd.com','acp-tecnopolis.com','guletecnologia.com','online.challenger.sg','ugreen.com.co','storage.ibazzar.net','image.made-in-china.com','ldnio.ec','novus.com.ec','velascostore.com','pcgaming.com.ec','macrowork.pe','portatilshoprd.com']);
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
 return res.status(410).json({error:'La generación se realiza en ChatGPT. Este servicio solo recupera fotografías del catálogo.'});
};
