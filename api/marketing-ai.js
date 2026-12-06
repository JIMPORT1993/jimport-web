const base='https://jzthabpvevvustttlreb.supabase.co', anon='sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const env=process.env;
const crypto=require('node:crypto');
const origin=()=>{const u=new URL(env.SOCIAL_ORIGIN);if(u.protocol!=='https:'||u.origin!==env.SOCIAL_ORIGIN)throw Error('Configura SOCIAL_ORIGIN HTTPS sin barra final');return u.origin;};
const key=()=>{if(!/^[a-f0-9]{64}$/i.test(env.SOCIAL_ENCRYPTION_KEY||''))throw Error('Configura clave de cifrado');return Buffer.from(env.SOCIAL_ENCRYPTION_KEY,'hex');};
function seal(v){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv);const b=Buffer.concat([c.update(JSON.stringify(v)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),b]).toString('base64url');}
function unseal(v){const b=Buffer.from(v,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]));}
const db=()=>{if(!env.SUPABASE_SERVICE_ROLE_KEY)throw Error('Configura servicio Supabase');return {apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json'};};
const table=base+'/rest/v1/jimport_social_connection';
const graph=()=> 'https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/';
const redirect=()=>origin()+'/api/marketing-ai';
function metaSetup(){
 const missing=[];let siteOrigin=null,appDomain=null,redirectUri=null,originError=null;
 try{siteOrigin=origin();appDomain=new URL(siteOrigin).hostname;redirectUri=siteOrigin+'/api/marketing-ai';}catch{originError='SOCIAL_ORIGIN debe ser HTTPS y no llevar barra final';missing.push('SOCIAL_ORIGIN');}
 if(!env.META_APP_ID)missing.push('META_APP_ID');
 if(!env.META_APP_SECRET)missing.push('META_APP_SECRET');
 if(!/^v\d+\.0$/.test(env.META_GRAPH_VERSION||''))missing.push('META_GRAPH_VERSION');
 if(!/^\d+$/.test(env.FB_PAGE_ID||''))missing.push('FB_PAGE_ID');
 if(!env.SUPABASE_SERVICE_ROLE_KEY)missing.push('SUPABASE_SERVICE_ROLE_KEY');
 if(!/^[a-f0-9]{64}$/i.test(env.SOCIAL_ENCRYPTION_KEY||''))missing.push('SOCIAL_ENCRYPTION_KEY');
 return {ready:missing.length===0,missing,appId:env.META_APP_ID||null,pageId:env.FB_PAGE_ID||null,socialOrigin:siteOrigin,appDomain,redirectUri,originError,
  appSettingsUrl:env.META_APP_ID?'https://developers.facebook.com/apps/'+encodeURIComponent(env.META_APP_ID)+'/settings/basic/':'https://developers.facebook.com/apps/',
  loginSettingsUrl:env.META_APP_ID?'https://developers.facebook.com/apps/'+encodeURIComponent(env.META_APP_ID)+'/fb-login/settings/':'https://developers.facebook.com/apps/'};
}
const metaReady=()=>metaSetup().ready;
function studioReturn(res,status,reason){
 let target='https://jimport-web.vercel.app/social-studio.html';
 try{target=origin()+'/social-studio.html';}catch{}
 const u=new URL(target);u.searchParams.set('meta',status);if(reason)u.searchParams.set('reason',String(reason).replace(/[<>\r\n]/g,' ').slice(0,180));
 return res.redirect(303,u.toString());
}
async function stored(){if(!metaReady())return null;const rows=await request(table+'?id=eq.meta&select=encrypted',{headers:db()});return rows.length?unseal(rows[0].encrypted):null;}
async function callback(req,res){
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
 res.setHeader('Set-Cookie','jimport_oauth=; Max-Age=0; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');
 if(req.query?.error)return studioReturn(res,'error',req.query.error_description||req.query.error);
 try{
  const setup=metaSetup();if(!setup.ready)return studioReturn(res,'error','Faltan variables de servidor: '+setup.missing.join(', '));
  const cookie=(req.headers.cookie||'').match(/(?:^|; )jimport_oauth=([^;]+)/)?.[1];
  const state=unseal(cookie||'');
  if(state.n!==req.query.state||state.exp<Date.now()||typeof req.query.code!=='string')return studioReturn(res,'error','La autorización expiró o no coincide el estado. Inicia la conexión nuevamente.');
  const params=new URLSearchParams({client_id:env.META_APP_ID,client_secret:env.META_APP_SECRET,redirect_uri:redirect(),code:req.query.code});
  const token=await request(graph()+'oauth/access_token?'+params);
  const long=await request(graph()+'oauth/access_token?'+new URLSearchParams({grant_type:'fb_exchange_token',client_id:env.META_APP_ID,client_secret:env.META_APP_SECRET,fb_exchange_token:token.access_token}));
  const pages=await request(graph()+'me/accounts?'+new URLSearchParams({fields:'id,name,access_token,instagram_business_account',limit:'100'}),{headers:{Authorization:'Bearer '+long.access_token}});
  const page=(pages.data||[]).find(p=>String(p.id)===String(env.FB_PAGE_ID));
  if(!page?.access_token)return studioReturn(res,'error','Meta no devolvió acceso a la página configurada. Revisa que tu perfil tenga acceso completo y el permiso pages_show_list.');
  const ig=page.instagram_business_account?.id||null;
  await post(table,{id:'meta',encrypted:seal({page:String(page.id),name:page.name,token:page.access_token,ig:ig?String(ig):null})},{...db(),Prefer:'resolution=merge-duplicates'});
  return studioReturn(res,'connected',ig?'Instagram vinculado':'Facebook conectado; Instagram aún no está vinculado a esta página');
 }catch(e){return studioReturn(res,'error',e?.message||'No se pudo completar la autorización. Revisa permisos y configuración de Meta.');}
}

const platforms=['Facebook','Instagram','Telegram'];
async function request(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(110000)});const d=await r.json().catch(()=>null);if(!r.ok||d?.ok===false)throw Error(d?.error?.message?'Meta: '+clean(d.error.message,170):'Servicio externo: HTTP '+r.status);return d;}
const post=(url,data,headers={})=>request(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
function configured(p){return Boolean(p==='Facebook'?env.FB_PAGE_ID&&env.FB_PAGE_TOKEN&&env.META_GRAPH_VERSION:p==='Instagram'?env.IG_USER_ID&&env.IG_ACCESS_TOKEN&&env.META_GRAPH_VERSION:p==='Telegram'?env.TELEGRAM_BOT_TOKEN&&env.TELEGRAM_CHAT_ID:false)}
const clean=(v,n=500)=>String(v??'').slice(0,n);
module.exports=async function(req,res){res.setHeader('Cache-Control','no-store');if(req.method==='GET'&&(req.query?.code||req.query?.error||req.query?.state))return callback(req,res);if(req.method!=='POST')return res.status(405).json({error:'Método no permitido'});const auth=req.headers.authorization;if(!/^Bearer \S+$/.test(auth||''))return res.status(401).json({error:'Inicia sesión'});const sh={apikey:anon,Authorization:auth};try{const admin=await post(base+'/rest/v1/rpc/jimport_is_admin',{},sh);if(admin!==true)return res.status(403).json({error:'Sin autorización'});}catch{return res.status(403).json({error:'No se pudo verificar administrador'});}
const b=req.body||{};try{
if(b.action==='connect-meta'){const setup=metaSetup();if(!setup.ready)return res.status(400).json({error:'Faltan variables en Vercel: '+setup.missing.join(', '),metaSetup:setup});const n=crypto.randomBytes(32).toString('base64url');res.setHeader('Set-Cookie','jimport_oauth='+seal({n,exp:Date.now()+600000})+'; Max-Age=600; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');return res.json({url:'https://www.facebook.com/'+env.META_GRAPH_VERSION+'/dialog/oauth?'+new URLSearchParams({client_id:env.META_APP_ID,redirect_uri:redirect(),state:n,scope:'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish',response_type:'code'})});}
if(b.action==='disconnect-meta'){if(!metaReady())throw Error('Meta no configurado');const r=await fetch(table+'?id=eq.meta',{method:'DELETE',headers:db()});if(!r.ok)throw Error('No se pudo desconectar');return res.json({ok:true});}
let connection=null,connectionError=null;try{connection=await stored();}catch(e){connectionError='No se pudo leer o descifrar la conexión de Meta. Comprueba que marketing-ai.sql esté instalado, que SUPABASE_SERVICE_ROLE_KEY sea válida y que SOCIAL_ENCRYPTION_KEY sea la misma con la que se autorizó.';}
const creds=connection?{FB_PAGE_ID:connection.page,FB_PAGE_TOKEN:connection.token,IG_USER_ID:connection.ig,IG_ACCESS_TOKEN:connection.token}:metaReady()?{}:env;
const available=p=>p==='Facebook'?Boolean(creds.FB_PAGE_ID&&creds.FB_PAGE_TOKEN&&env.META_GRAPH_VERSION):p==='Instagram'?Boolean(creds.IG_USER_ID&&creds.IG_ACCESS_TOKEN&&env.META_GRAPH_VERSION):configured(p);
if(b.action==='status')return res.json({free:true,metaReady:metaReady(),metaSetup:metaSetup(),account:connection?.name||null,connectionError,networks:Object.fromEntries(platforms.map(p=>[p,available(p)]))});
if(b.action==='publish'){const p=b.platform;if(!platforms.includes(p)||!available(p))return res.status(400).json({error:'Plataforma no configurada'});if(!/^[a-f0-9-]{36}$/i.test(b.job||''))return res.status(400).json({error:'Identificador inválido'});const caption=clean(b.caption,p==='Telegram'?1024:2200);if(!caption.trim()||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.image||'')||b.image.length>3500000)return res.status(400).json({error:'Texto o imagen JPG inválidos (máximo 2.6 MB)'});const bytes=Buffer.from(b.image.split(',')[1],'base64');if(bytes[0]!==255||bytes[1]!==216)return res.status(400).json({error:'JPG inválido'});const table=base+'/rest/v1/jimport_marketing_posts';const claim=await fetch(table,{method:'POST',headers:{...sh,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({job:b.job,platform:p,status:'pending',caption})});if(claim.status===409)return res.status(409).json({error:'Este envío ya fue registrado; consulta historial antes de repetir'});if(!claim.ok)return res.status(503).json({error:'Ejecuta primero el SQL de Marketing IA'});const update=async(status,external_id)=>{const r=await fetch(table+'?job=eq.'+b.job+'&platform=eq.'+p,{method:'PATCH',headers:{...sh,'Content-Type':'application/json'},body:JSON.stringify({status,external_id})});return r.ok};let id;try{const graph='https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/';const file=new Blob([bytes],{type:'image/jpeg'});if(p==='Facebook'){const form=new FormData();form.append('source',file,'jimport.jpg');form.append('caption',caption);form.append('access_token',creds.FB_PAGE_TOKEN);const d=await request(graph+encodeURIComponent(creds.FB_PAGE_ID)+'/photos',{method:'POST',body:form});id=d.post_id||d.id;}else if(p==='Telegram'){const form=new FormData();form.append('chat_id',env.TELEGRAM_CHAT_ID);form.append('caption',caption);form.append('photo',file,'jimport.jpg');const d=await request('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/sendPhoto',{method:'POST',body:form});id=d.result?.message_id;}else{const path=b.job+'.jpg';const r=await fetch(base+'/storage/v1/object/jimport-marketing/'+path,{method:'POST',headers:{...sh,'Content-Type':'image/jpeg','x-upsert':'false'},body:bytes});if(!r.ok)throw Error('No se pudo guardar imagen de Instagram');const url=base+'/storage/v1/object/public/jimport-marketing/'+path;const root=graph+encodeURIComponent(creds.IG_USER_ID);const d=await post(root+'/media',{image_url:url,caption,access_token:creds.IG_ACCESS_TOKEN});if(!d.id)throw Error('Sin contenedor');const result=await post(root+'/media_publish',{creation_id:d.id,access_token:creds.IG_ACCESS_TOKEN});id=result.id;}if(!id)throw Error('Sin identificador de publicación');}catch{await update('uncertain',null).catch(()=>{});return res.status(502).json({error:'Envío no confirmado. Revisa la red social antes de reintentar; no se reenvía automáticamente.'});}const logged=await update('published',String(id)).catch(()=>false);return res.json({id:String(id),logged});}
if(b.action==='history'){const d=await request(base+'/rest/v1/jimport_marketing_posts?select=job,platform,status,external_id,created_at&order=created_at.desc&limit=50',{headers:sh});return res.json({history:d});}return res.status(400).json({error:'Acción desconocida'});
}catch(e){return res.status(502).json({error:clean(e.message,200)});}};