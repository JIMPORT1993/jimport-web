'use strict';
const crypto = require('node:crypto');
const ORIGIN = 'https://jimport-web.vercel.app';
const REDIRECT = ORIGIN + '/api/mercadolibre/callback';
const CLIENT = '5123576616998167';
const DB = 'https://jzthabpvevvustttlreb.supabase.co';
const KEY = 'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const API = 'https://api.mercadolibre.com';
const secret = () => process.env.JIMPORT_ML_CLIENT_SECRET;
const rand = () => crypto.randomBytes(32).toString('base64url');
const key = () => crypto.createHash('sha256').update('jimport-ml-v1:'+secret()).digest();
function seal(value) {
  const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key(),iv);
  const data=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);
  return Buffer.concat([iv,c.getAuthTag(),data]).toString('base64url');
}
function unseal(value) {
  try { if(!secret()||!value)return null; const b=Buffer.from(value,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));
    d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString());
  } catch {return null;}
}
function cookie(req,name){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);}
function setCookies(res, entries){res.setHeader('Set-Cookie',entries.map(([name,value,age])=>name+'='+value+'; Path=/api/mercadolibre; HttpOnly; Secure; SameSite=Lax; Max-Age='+age));}
function reply(res,status,value){return res.status(status).json(value);}
function fail(message,status=400){const e=new Error(message);e.status=status;throw e;}
async function json(url,options={}) {
  const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000)});
  let body;try{body=await r.json();}catch{body={};}
  return {ok:r.ok,status:r.status,body};
}
async function admin(req){
  const auth=req.headers.authorization||'';
  if(!/^Bearer [^\s]+$/.test(auth))fail('Inicia sesión como administrador.',401);
  const headers={apikey:KEY,Authorization:auth};
  const [user,role]=await Promise.all([json(DB+'/auth/v1/user',{headers}),json(DB+'/rest/v1/rpc/jimport_is_admin',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'})]);
  if(!user.ok||!user.body.id||!role.ok||role.body!==true)fail('Acceso exclusivo para administradores.',403);
  return user.body.id;
}
async function exchange(params){
  const r=await json(API+'/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:CLIENT,client_secret:secret()})});
  if(!r.ok||!r.body.access_token||!r.body.refresh_token)fail('Mercado Libre no autorizó la conexión. Comprueba la aprobación o vuelve a conectar.',409);
  return {access:r.body.access_token,refresh:r.body.refresh_token,expiry:Date.now()+Number(r.body.expires_in||21600)*1000};
}
async function ml(path,token,options={}){return json(API+path,{...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});}
function redirect(res,result){res.statusCode=303;res.setHeader('Location',ORIGIN+'/admin.html?ml='+result+'#jimportMLPanel');res.end();}
async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
  try{
    if(req.method==='GET'){
      if(!secret())return redirect(res,'config');
      const state=unseal(cookie(req,'jml_state'));
      setCookies(res,[['jml_state','',0]]);
      if(!state||state.exp<Date.now()||typeof req.query?.state!=='string'||req.query.state!==state.state||typeof req.query?.code!=='string')return redirect(res,'error');
      const token=await exchange({grant_type:'authorization_code',code:req.query.code,redirect_uri:REDIRECT,code_verifier:state.verifier});
      const me=await ml('/users/me',token.access);
      if(!me.ok||me.body.site_id!=='MEC')return redirect(res,'country');
      setCookies(res,[['jml_state','',0],['jml_session',seal({...token,uid:state.uid,seller:me.body.id,nickname:me.body.nickname}),30*86400]]);
      return redirect(res,'connected');
    }
    if(req.method!=='POST')return reply(res,405,{error:'Método no permitido.'});
    if(req.headers.origin!==ORIGIN)return reply(res,403,{error:'Origen no autorizado.'});
    const uid=await admin(req);
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
    const s=unseal(cookie(req,'jml_session'));
    const valid=s?.uid===uid;
    if(body.action==='status')return reply(res,200,{configured:!!secret(),connected:!!secret()&&valid,seller:valid?s.nickname:null,livePublishing:false});
    if(body.action==='disconnect'){setCookies(res,[['jml_state','',0],['jml_session','',0]]);return reply(res,200,{connected:false});}
    if(!secret())fail('Pendiente: configurar el secreto de la aplicación en Vercel.',503);
    if(body.action==='connect'){
      const state=rand(),verifier=rand();
      setCookies(res,[['jml_state',seal({uid,state,verifier,exp:Date.now()+600000}),600]]);
      const url=new URL('https://auth.mercadolibre.com.ec/authorization');
      url.search=new URLSearchParams({response_type:'code',client_id:CLIENT,redirect_uri:REDIRECT,state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}).toString();
      return reply(res,200,{url:url.toString()});
    }
    if(!valid)fail('Conecta primero tu cuenta de Mercado Libre Ecuador.',401);
    // Only read-only metadata and the official non-publishing validator are exposed.
    if(!['metadata','validate'].includes(body.action))fail('Acción no disponible. La publicación real está bloqueada.',403);
    let token=s;
    if(s.expiry<Date.now()+60000){
      token={...s,...await exchange({grant_type:'refresh_token',refresh_token:s.refresh})};
      setCookies(res,[['jml_session',seal(token),30*86400]]);
    }
    if(body.action==='metadata'){
      const title=String(body.title||'').trim().slice(0,120);
      const [types,cats]=await Promise.all([ml('/sites/MEC/listing_types',token.access),ml('/sites/MEC/domain_discovery/search?q='+encodeURIComponent(title),token.access)]);
      return reply(res,200,{types:types.ok?types.body:[],categories:cats.ok?cats.body:[]});
    }
    const p=body.payload;
    if(!p||!/^MEC\d+$/.test(p.category_id||'')||!p.title||!Number.isFinite(p.price)||p.price<=0||!Number.isInteger(p.available_quantity)||p.available_quantity<1||!Array.isArray(p.pictures)||!p.pictures.length)fail('Completa categoría, precio, cantidad y fotografías.');
    const data=await ml('/items/validate',token.access,{method:'POST',body:JSON.stringify(p)});
    return reply(res,200,{valid:data.ok,details:data.body,httpStatus:data.status});
  }catch(e){if(req.method==='GET')return redirect(res,'error');return reply(res,e.status||500,{error:e.status?e.message:'No se pudo completar la consulta. Intenta nuevamente.'});}
}
module.exports=handler;
module.exports._test={seal,unseal};
