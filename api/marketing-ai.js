const base='https://jzthabpvevvustttlreb.supabase.co', anon='sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const env=process.env;
const crypto=require('node:crypto');
const facebookPhotoJob=id=>crypto.createHash('sha256').update('jimport:facebook-photos:'+id).digest('hex').slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
const SITE_FALLBACK='https://jimport-web.vercel.app';
const origin=()=>{const raw=String(env.SOCIAL_ORIGIN||'').trim();const u=new URL(raw);if(u.protocol!=='https:'||u.origin!==raw)throw Error('SOCIAL_ORIGIN debe ser https://jimport-web.vercel.app sin barra final');return u.origin;};
const safeOrigin=()=>{try{return origin();}catch{return SITE_FALLBACK;}};
const studioReturn=(status,reason,extra={})=>{const u=new URL('/social-studio.html',safeOrigin());u.searchParams.set('meta',status);if(reason)u.searchParams.set('reason',reason);if(extra.detail)u.searchParams.set('detail',String(extra.detail).slice(0,180));if(extra.trace&&/^[A-Za-z0-9_-]{4,80}$/.test(extra.trace))u.searchParams.set('trace',extra.trace);return u.toString();};
const key=()=>{if(!/^[a-f0-9]{64}$/i.test(env.SOCIAL_ENCRYPTION_KEY||''))throw Error('Configura clave de cifrado');return Buffer.from(env.SOCIAL_ENCRYPTION_KEY,'hex');};
function seal(v){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv);const b=Buffer.concat([c.update(JSON.stringify(v)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),b]).toString('base64url');}
function unseal(v){const b=Buffer.from(v,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]));}
const db=()=>{if(!env.SUPABASE_SERVICE_ROLE_KEY)throw Error('Configura servicio Supabase');return {apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json'};};
const table=base+'/rest/v1/jimport_social_connection';
const metaDiagnostics=()=>{
 const missing=[];
 let site=null;
 try{site=origin();}catch{missing.push('SOCIAL_ORIGIN');}
 if(!/^\d+$/.test(env.META_APP_ID||''))missing.push('META_APP_ID');
 if(!env.META_APP_SECRET)missing.push('META_APP_SECRET');
 if(!/^v\d+\.\d+$/.test(env.META_GRAPH_VERSION||''))missing.push('META_GRAPH_VERSION');
 if(!/^\d+$/.test(env.FB_PAGE_ID||''))missing.push('FB_PAGE_ID');
 try{key();}catch{missing.push('SOCIAL_ENCRYPTION_KEY');}
 try{db();}catch{missing.push('SUPABASE_SERVICE_ROLE_KEY');}
 const effective=site||SITE_FALLBACK;
 return {
  ready:missing.length===0,
  missing:[...new Set(missing)],
  appId:/^\d+$/.test(env.META_APP_ID||'')?env.META_APP_ID:null,
  domain:effective.replace(/^https?:\/\//,''),
  redirectUri:effective+'/api/marketing-ai',
  graphVersion:env.META_GRAPH_VERSION||null
 };
};
const metaReady=()=>metaDiagnostics().ready;
const graph=()=> 'https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/';
const redirect=()=>origin()+'/api/marketing-ai';
async function stored(){if(!metaReady())return null;const rows=await request(table+'?id=eq.meta&select=encrypted',{headers:db()});return rows.length?unseal(rows[0].encrypted):null;}
async function callback(req,res){
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Set-Cookie','jimport_oauth=; Max-Age=0; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');
 const finish=(status,reason,extra)=>res.redirect(303,studioReturn(status,reason,extra));
 const q=req.query||{};
 if(q.error){
  const denied=String(q.error)==='access_denied';
  return finish(denied?'cancelled':'error',denied?'access_denied':'meta_oauth_error');
 }
 const diagnostic=metaDiagnostics();
 if(!diagnostic.ready)return finish('error','server_config_missing');
 let stage='oauth_state_validation';
 try{
  const cookie=(req.headers.cookie||'').match(/(?:^|; )jimport_oauth=([^;]+)/)?.[1];
  if(!cookie)return finish('error','state_cookie_missing');
  const state=unseal(cookie);
  if(!q.state||state.n!==q.state||!state.exp||state.exp<Date.now())return finish('error','state_invalid');
  if(typeof q.code!=='string'||!q.code)return finish('error','authorization_code_missing');

  stage='oauth_code_exchange';
  const callbackUri=typeof state.redirectUri==='string'?state.redirectUri:redirect();
  const params=new URLSearchParams({client_id:env.META_APP_ID,client_secret:env.META_APP_SECRET,redirect_uri:callbackUri,code:q.code});
  const token=await request(graph()+'oauth/access_token?'+params);
  if(!token?.access_token)throw Object.assign(new Error('Meta no devolvió access token'),{service:'meta',providerCode:'missing_access_token'});

  stage='oauth_long_lived_token_exchange';
  const long=await request(graph()+'oauth/access_token?'+new URLSearchParams({grant_type:'fb_exchange_token',client_id:env.META_APP_ID,client_secret:env.META_APP_SECRET,fb_exchange_token:token.access_token}));
  if(!long?.access_token)throw Object.assign(new Error('Meta no devolvió token de larga duración'),{service:'meta',providerCode:'missing_long_lived_access_token'});

  stage='facebook_permission_diagnostics';
  const permissionResult=await request(graph()+'me/permissions',{headers:{Authorization:'Bearer '+long.access_token}});
  const permissionRows=Array.isArray(permissionResult.data)?permissionResult.data:[];
  const permissionStatus=Object.fromEntries(permissionRows.map(p=>[String(p.permission||''),String(p.status||'unknown')]));
  const requiredPermissions=['pages_show_list','pages_read_engagement','pages_manage_posts'];
  const missingPermissions=requiredPermissions.filter(name=>permissionStatus[name]!=='granted');
  const bearer={headers:{Authorization:'Bearer '+long.access_token}};
  const pageFields='id,name,access_token,instagram_business_account';
  const pageParams=()=>new URLSearchParams({fields:pageFields,limit:'100'});
  const accessiblePages=[];
  const addPages=rows=>{for(const item of (Array.isArray(rows)?rows:[])){if(item?.id&&!accessiblePages.some(p=>String(p.id)===String(item.id)))accessiblePages.push(item);}};
  let userPageCount=0,businessCount=0,businessPageCount=0,businessLookupError=null;

  // First try the standard user Pages edge.
  stage='facebook_page_lookup';
  try{
   const pages=await request(graph()+'me/accounts?'+pageParams(),bearer);
   addPages(pages.data);
   userPageCount=accessiblePages.length;
  }catch(error){
   businessLookupError=error?.providerMessage||'No se pudo consultar la lista de páginas del perfil.';
  }

  const normalizePageName=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
  const targetName='jimport tecnologia premium';
  const findTarget=()=>{
   const byId=accessiblePages.find(p=>String(p.id)===String(env.FB_PAGE_ID));
   if(byId)return byId;
   const named=accessiblePages.filter(p=>normalizePageName(p.name)===targetName);
   return named.length===1?named[0]:null;
  };
  let page=findTarget();

  // Pages assigned through a Business Portfolio may not appear in /me/accounts.
  // If the user granted business_management, also inspect only businesses they administer.
  if(!page&&permissionStatus.business_management==='granted'){
   stage='facebook_business_page_lookup';
   try{
    const businessResult=await request(graph()+'me/businesses?'+new URLSearchParams({fields:'id,name',limit:'100'}),bearer);
    const businesses=Array.isArray(businessResult.data)?businessResult.data:[];
    businessCount=businesses.length;
    for(const business of businesses.slice(0,25)){
     if(!business?.id)continue;
     for(const edge of ['owned_pages','client_pages']){
      try{
       const result=await request(graph()+encodeURIComponent(String(business.id))+'/'+edge+'?'+pageParams(),bearer);
       const before=accessiblePages.length;
       addPages(result.data);
       businessPageCount+=accessiblePages.length-before;
      }catch(error){
       if(!businessLookupError)businessLookupError=error?.providerMessage||'Meta no permitió consultar las páginas del portafolio comercial.';
      }
     }
    }
    page=findTarget();
   }catch(error){
    businessLookupError=error?.providerMessage||'Meta no permitió consultar los portafolios comerciales.';
   }
  }

  console.info('[JIMPORT_META_PAGE_LOOKUP]',JSON.stringify({
   userPageCount,
   businessCount,
   businessPageCount,
   businessManagementGranted:permissionStatus.business_management==='granted',
   targetPageFound:Boolean(page)
  }));

  if(!page){
   if(missingPermissions.length)return finish('error','meta_permissions_not_granted',{detail:'Meta no confirmó estos permisos: '+missingPermissions.join(', ')+'. Se solicitará autorización de nuevo.'});
   if(permissionStatus.business_management!=='granted')return finish('error','business_management_permission_required',{detail:'Meta autorizó los permisos de páginas, pero no devolvió JIMPORT desde el perfil. La página pertenece al portafolio comercial. Falta conceder business_management para consultar sus activos. Habilita ese permiso en el caso de uso de Meta y vuelve a conectar.'});
   if(businessLookupError)return finish('error','business_pages_lookup_failed',{detail:'No se pudieron consultar los activos del portafolio comercial: '+businessLookupError});
   const namedMatches=accessiblePages.filter(p=>normalizePageName(p.name)===targetName);
   const reason=namedMatches.length>1?'multiple_jimport_pages_found':accessiblePages.length===1?'configured_page_id_mismatch_verify_jimport_page':accessiblePages.length?'jimport_page_not_found_check_page_access':'facebook_profile_has_no_page_access';
   return finish('error',reason,{detail:'Meta devolvió '+accessiblePages.length+' páginas accesibles en total (perfil y portafolio), pero ninguna coincide con el ID configurado ni con el nombre exacto JIMPORT Tecnología Premium.'});
  }
  if(!page.access_token)return finish('error','page_access_token_missing');
  const missingInstagram=['pages_show_list','pages_read_engagement','instagram_basic','instagram_content_publish'].filter(name=>permissionStatus[name]!=='granted');
  if(page.instagram_business_account?.id&&missingInstagram.length)return finish('error','meta_permissions_not_granted',{detail:'Autoriza estos permisos para Instagram: '+missingInstagram.join(', ')});

  const instagramId=page.instagram_business_account?.id||null;
  stage='supabase_connection_save';
  await post(table,{id:'meta',encrypted:seal({page:String(page.id),name:page.name,token:page.access_token,userToken:long.access_token,ig:instagramId?String(instagramId):null})},{...db(),Prefer:'resolution=merge-duplicates'});
  return finish(instagramId?'connected':'facebook_connected',instagramId?'':'instagram_not_linked');
 }catch(error){
  const detail={
   stage,
   service:error?.service||'unknown',
   httpStatus:error?.httpStatus||null,
   providerCode:error?.providerCode||null,
   providerType:error?.providerType||null,
   providerSubcode:error?.providerSubcode||null,
   providerMessage:error?.providerMessage||null,
   providerTitle:error?.providerTitle||null,
   fbtraceId:error?.fbtraceId||null
  };
  console.error('[JIMPORT_META_OAUTH]',JSON.stringify(detail));
  // Expose only non-secret provider diagnostics to the return URL.
  // Never include OAuth codes, tokens, or app secrets. Only a short Meta error message and trace ID are shown.
  const safeNumber=value=>/^\d{1,8}$/.test(String(value??''))?String(value):'';
  const reason=[
   stage+'_failed',
   Number.isInteger(detail.httpStatus)?'http'+detail.httpStatus:null,
   detail.service==='meta'?'meta':null,
   safeNumber(detail.providerCode)?'code'+safeNumber(detail.providerCode):null,
   safeNumber(detail.providerSubcode)?'subcode'+safeNumber(detail.providerSubcode):null
  ].filter(Boolean).join('_');
  return finish('error',reason,{detail:[detail.providerTitle,detail.providerMessage].filter(Boolean).join(': '),trace:detail.fbtraceId});
 }
}

const platforms=['Facebook','Instagram','Telegram'];
async function request(url,opts={}){
 const r=await fetch(url,{...opts,signal:AbortSignal.timeout(110000)});
 const d=await r.json().catch(()=>null);
 if(!r.ok||d?.ok===false){
  let host='unknown';
  try{host=new URL(url).hostname;}catch{}
  const error=new Error('External service request failed');
  error.service=host==='graph.facebook.com'?'meta':host.endsWith('.supabase.co')?'supabase':host;
  error.httpStatus=r.status;
  error.providerCode=d?.error?.code??d?.code??null;
  error.providerType=d?.error?.type??null;
  error.providerSubcode=d?.error?.error_subcode??null;
  error.providerMessage=clean(d?.error?.message||d?.error?.error_user_msg||d?.message||'',180);
  error.providerTitle=clean(d?.error?.error_user_title||'',120);
  error.fbtraceId=d?.error?.fbtrace_id||r.headers.get('x-fb-trace-id')||r.headers.get('x-fb-request-id')||null;
  throw error;
 }
 return d;
}
const post=(url,data,headers={})=>request(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
const postForm=(url,data)=>request(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data)});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitForInstagramMedia(id,token,isVideo=false){
 const attempts=isVideo?48:12;
 for(let attempt=0;attempt<attempts;attempt++){
  const status=await request(graph()+encodeURIComponent(id)+'?'+new URLSearchParams({fields:'status_code',access_token:token}));
  if(status.status_code==='FINISHED')return;
  if(status.status_code==='ERROR'||status.status_code==='EXPIRED')throw Error('Meta no pudo procesar una diapositiva: '+(status.status||status.status_code));
  await sleep(1000);
 }
 throw Error(isVideo?'Instagram sigue procesando el video. Espera un momento y revisa el estado antes de volver a publicar.':'Meta todavía está procesando una imagen. No se publicó el carrusel.');
}
function configured(p){return Boolean(p==='Facebook'?env.FB_PAGE_ID&&env.FB_PAGE_TOKEN&&env.META_GRAPH_VERSION:p==='Instagram'?env.IG_USER_ID&&env.IG_ACCESS_TOKEN&&env.META_GRAPH_VERSION:p==='Telegram'?env.TELEGRAM_BOT_TOKEN&&env.TELEGRAM_CHAT_ID:false)}
const clean=(v,n=500)=>String(v??'').slice(0,n);
module.exports=async function(req,res){res.setHeader('Cache-Control','no-store');if(req.method==='GET')return callback(req,res);if(req.method!=='POST')return res.status(405).json({error:'Método no permitido'});const auth=req.headers.authorization;if(!/^Bearer \S+$/.test(auth||''))return res.status(401).json({error:'Inicia sesión'});const sh={apikey:anon,Authorization:auth};try{const admin=await post(base+'/rest/v1/rpc/jimport_is_admin',{},sh);if(admin!==true)return res.status(403).json({error:'Sin autorización'});}catch{return res.status(403).json({error:'No se pudo verificar administrador'});}
const b=req.body||{};try{
if(b.action==='prepare-video-storage'){
 const url=base+'/storage/v1/bucket/jimport-ai-campaigns',headers=db();
 const bucket=await request(url,{headers});
 const limit=50*1024*1024;
 const types=bucket.allowed_mime_types;
 const needsTypes=Array.isArray(types)&&(!types.includes('video/mp4')||!types.includes('image/jpeg'));
 const needsLimit=bucket.file_size_limit!=null&&Number(bucket.file_size_limit)<limit;
 if(needsTypes||needsLimit){
  await request(url,{method:'PUT',headers,body:JSON.stringify({public:bucket.public,allowed_mime_types:Array.isArray(types)?[...new Set([...types,'video/mp4','image/jpeg'])]:null,file_size_limit:needsLimit?limit:bucket.file_size_limit})});
 }
 const verified=await request(url,{headers});
 if((Array.isArray(verified.allowed_mime_types)&&!verified.allowed_mime_types.includes('video/mp4'))||(verified.file_size_limit!=null&&Number(verified.file_size_limit)<limit))return res.status(502).json({error:'No se pudo habilitar el almacenamiento MP4 de 50 MB.'});
 return res.json({ok:true});
}

if(b.action==='connect-meta'){if(!metaReady()){const d=metaDiagnostics();return res.status(400).json({error:'Faltan variables de servidor: '+d.missing.join(', ')+'. URI OAuth esperada: '+d.redirectUri,diagnostics:d});}const n=crypto.randomBytes(32).toString('base64url'),callbackUri=redirect();res.setHeader('Set-Cookie','jimport_oauth='+seal({n,exp:Date.now()+600000,redirectUri:callbackUri})+'; Max-Age=600; Path=/api/marketing-ai; Secure; HttpOnly; SameSite=Lax');return res.json({url:'https://www.facebook.com/'+env.META_GRAPH_VERSION+'/dialog/oauth?'+new URLSearchParams({client_id:env.META_APP_ID,redirect_uri:callbackUri,state:n,scope:'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish,business_management',auth_type:'rerequest',return_scopes:'true',response_type:'code'})});}
if(b.action==='disconnect-meta'){if(!metaReady())throw Error('Meta no configurado');const r=await fetch(table+'?id=eq.meta',{method:'DELETE',headers:db()});if(!r.ok)throw Error('No se pudo desconectar');return res.json({ok:true});}
const diagnostic=metaDiagnostics();
let connection=null,connectionStoreReady=null,connectionStoreError=null;
if(diagnostic.ready){
 try{connection=await stored();connectionStoreReady=true;}
 catch{connectionStoreReady=false;connectionStoreError='No se pudo leer la conexión guardada en Supabase. Comprueba que exista la tabla jimport_social_connection.';if(b.action!=='status')throw Error(connectionStoreError);}
}
const creds=connection?{FB_PAGE_ID:connection.page,FB_PAGE_TOKEN:connection.token,IG_USER_ID:connection.ig,IG_ACCESS_TOKEN:connection.userToken}:diagnostic.ready?{}:env;
// Recover Instagram from a complete, independently configured server credential pair.
if(!(creds.IG_USER_ID&&creds.IG_ACCESS_TOKEN)&&env.IG_USER_ID&&env.IG_ACCESS_TOKEN){
  Object.assign(creds,{IG_USER_ID:env.IG_USER_ID,IG_ACCESS_TOKEN:env.IG_ACCESS_TOKEN});
}
const available=p=>p==='Facebook'?Boolean(creds.FB_PAGE_ID&&creds.FB_PAGE_TOKEN&&env.META_GRAPH_VERSION):p==='Instagram'?Boolean(creds.IG_USER_ID&&creds.IG_ACCESS_TOKEN&&env.META_GRAPH_VERSION):configured(p);

if(b.action==='catalog-bulk-status'){
 const networks={};
 await Promise.all(['Facebook','Instagram'].map(async p=>{
  if(!available(p)){networks[p]={ready:false,message:'Conecta Meta desde Social Studio.'};return;}
  try{
   const id=p==='Facebook'?creds.FB_PAGE_ID:creds.IG_USER_ID,token=p==='Facebook'?creds.FB_PAGE_TOKEN:creds.IG_ACCESS_TOKEN;
   const target=await request(graph()+encodeURIComponent(id)+'?'+new URLSearchParams({fields:p==='Facebook'?'id,name':'id,username',access_token:token}));
   if(String(target.id)!==String(id))throw Error('La cuenta devuelta por Meta no coincide.');
   const result={ready:true,name:target.name||target.username||'Cuenta autorizada'};
   if(p==='Instagram'){
    const quota=await request(graph()+encodeURIComponent(id)+'/content_publishing_limit?'+new URLSearchParams({fields:'quota_usage,config',access_token:token}));
    const q=quota.data?.[0],total=Number(q?.config?.quota_total),used=Number(q?.quota_usage);
    if(!Number.isFinite(total)||total<=0||!Number.isFinite(used)||used<0)throw Error('Meta no informó el cupo de publicaciones.');
    result.remaining=Math.max(0,total-used);result.total=total;
   }
   networks[p]=result;
  }catch(e){networks[p]={ready:false,message:clean(e.providerMessage||e.message,180)};}
 }));
 return res.json({networks});
}
if(b.action==='catalog-bulk-publish'){
 if(!['Facebook','Instagram'].includes(b.platform)||!available(b.platform))return res.status(400).json({error:'Red no conectada.'});
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.productId||'')||!Number.isInteger(b.part)||b.part<0||b.part>100)return res.status(400).json({error:'Producto o parte inválida.'});
 const productId=b.productId.toLowerCase(),channel=b.platform.toLowerCase(),stateKey=channel+'_status',idKey=channel+'_post_id';
 const product=(await request(base+'/rest/v1/products?id=eq.'+productId+'&select=id,active',{headers:sh}))[0];
 if(!product||product.active===false)return res.status(409).json({error:'El producto dejó de estar disponible en el catálogo.'});
 const media=b.media,prefix='/storage/v1/object/public/jimport-ai-campaigns/bulk-social-v1/'+productId+'/';
 if(!Array.isArray(media)||!media.length||media.length>10||media.some(x=>{try{const u=new URL(x.url);return x.type!=='image'||u.protocol!=='https:'||u.hostname!=='jzthabpvevvustttlreb.supabase.co'||!u.pathname.startsWith(prefix)||!/^[a-f0-9]{64}\.jpg$/.test(u.pathname.slice(prefix.length));}catch{return true;}}))return res.status(400).json({error:'Fotos del lote inválidas.'});
 const [campaigns,legacy]=await Promise.all([
  request(base+'/rest/v1/jimport_ai_campaigns?product_id=eq.'+productId+'&select=id,'+stateKey+','+idKey,{headers:sh}),
  request(base+'/rest/v1/jimport_social_queue?product_id=eq.'+productId+'&select='+stateKey+','+idKey,{headers:sh})
 ]);
 const prior=[...campaigns,...legacy].find(x=>x[idKey]||['published','uncertain','publishing','review'].includes(x[stateKey]));
 if(prior)return res.json({skipped:true,reason:prior[idKey]||prior[stateKey]==='published'?'Ya existe una publicación anterior.':'Existe un envío anterior por verificar.'});
 const campaignIds=campaigns.map(x=>x.id).filter(x=>/^[a-f0-9-]{36}$/i.test(x));
 if(campaignIds.length){
  const logs=await request(base+'/rest/v1/jimport_marketing_posts?job=in.('+campaignIds.join(',')+')&platform=eq.'+b.platform+'&select=status,external_id',{headers:sh});
  if(logs.some(x=>x.external_id||['published','pending','uncertain'].includes(x.status)))return res.json({skipped:true,reason:'Hay un envío anterior registrado en Studio.'});
 }
 const job=crypto.createHash('sha256').update('jimport:catalog-social-v1:'+productId+':'+b.part).digest('hex').slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
 if(b.job!==job)return res.status(400).json({error:'Identificador de lote inválido.'});
 const previous=(await request(base+'/rest/v1/jimport_marketing_posts?job=eq.'+job+'&platform=eq.'+b.platform+'&select=status,external_id',{headers:sh}))[0];
 if(previous)return res.json({skipped:true,reason:previous.status==='published'?'Ya publicado.':'Envío anterior por verificar.',previousStatus:previous.status,id:previous.external_id});
 b.action='publish';delete b.variant;delete b.format;
}
if(b.action==='status'){
 let appCredentialCheck={status:'not_checked',message:'No se pudo comprobar la aplicación.'};
 if(diagnostic.ready){
  try{
   const probe=await request(graph()+'oauth/access_token?'+new URLSearchParams({client_id:env.META_APP_ID,client_secret:env.META_APP_SECRET,grant_type:'client_credentials'}));
   appCredentialCheck={status:probe?.access_token?'verified':'failed',message:probe?.access_token?'Meta aceptó el App ID y el App Secret.':'Meta no devolvió un token de aplicación.'};
  }catch(error){
   appCredentialCheck={status:'failed',message:error.providerMessage||'Meta rechazó las credenciales de la aplicación.',code:error.providerCode||null,httpStatus:error.httpStatus||null,trace:error.fbtraceId||null};
  }
 }
 return res.json({free:true,metaReady:diagnostic.ready,diagnostics:diagnostic,appCredentialCheck,account:connection?.name||null,connectionStoreReady,connectionStoreError,networks:Object.fromEntries(platforms.map(p=>[p,p==='Facebook'?false:available(p)]))});
}
if(b.action==='reset-publication'){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.job||''))return res.status(400).json({error:'Identificador inválido'});
 const legacy=b.legacy===true,tableName=legacy?'jimport_social_queue':'jimport_ai_campaigns',keyName=legacy?'product_id':'id';
 const target=base+'/rest/v1/'+tableName+'?'+keyName+'=eq.'+encodeURIComponent(b.job);
 const rows=await request(target+'&select=*',{headers:sh});const row=rows[0];
 if(!row)return res.status(404).json({error:'Registro no encontrado'});
 const privileged=db(), errors=[],results={};
 if(row.facebook_status==='publishing'||row.instagram_status==='publishing')return res.status(409).json({error:'La publicación está en curso. Espera a que termine.'});
 const logs=legacy?[]:await request(base+'/rest/v1/jimport_marketing_posts?job=eq.'+encodeURIComponent(b.job)+'&select=*',{headers:sh});
 const patch=async(url,values,headers)=>{const r=await fetch(url,{method:'PATCH',headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(values)});if(!r.ok||!(await r.json().catch(()=>[])).length)throw Error('No se pudo actualizar el registro de Supabase');};
 if(!legacy){
 const secondaryUrl=base+'/rest/v1/jimport_marketing_posts?job=eq.'+facebookPhotoJob(b.job)+'&platform=eq.Facebook';
 const secondary=(await request(secondaryUrl+'&select=*',{headers:sh}))[0];
 if(secondary){
  if(secondary.status==='pending'&&Date.now()-new Date(secondary.created_at).getTime()<900000)return res.status(409).json({error:'Las fotos de Facebook todavía se están publicando.'});
  try{
   const id=String(secondary.external_id||'');
   if(!(Array.isArray(b.manuallyRemoved)&&b.manuallyRemoved.includes('Facebook (fotos)'))){
    if(!/^\d+(?:_\d+)?$/.test(id))throw Error('Verifica y elimina manualmente la publicación de fotografías.');
    const result=await request(graph()+encodeURIComponent(id),{method:'DELETE',headers:{Authorization:'Bearer '+creds.FB_PAGE_TOKEN}});
    if(result?.success!==true)throw Error('Meta no confirmó la eliminación de fotos.');
   }
   const removed=await fetch(secondaryUrl,{method:'DELETE',headers:privileged});if(!removed.ok)throw Error('No se pudo limpiar el registro de fotos.');
   results['Facebook (fotos)']='Eliminación confirmada';
  }catch(e){return res.status(409).json({error:'No se pudo reiniciar la publicación adicional de fotos.',errors:[{platform:'Facebook (fotos)',error:clean(e.providerMessage||e.message,220),manualRequired:true}],results});}
 }
 }
 // Lock pending legacy work by withdrawing approval before network operations.
 if(legacy)await patch(target+'&facebook_status=neq.publishing&instagram_status=neq.publishing',{approved_at:null},privileged);
 for(const platform of ['Facebook','Instagram']){
  const prefix=platform.toLowerCase(),statusKey=prefix+'_status',idKey=prefix+'_post_id';
  const log=logs.find(x=>x.platform===platform),id=String(row[idKey]||log?.external_id||'');
  const needs=Boolean(id||['published','uncertain','review','publishing'].includes(row[statusKey])||['published','uncertain','pending'].includes(log?.status));
  try{
   if(needs&&!(Array.isArray(b.manuallyRemoved)&&b.manuallyRemoved.includes(platform))){
    if(!id)throw Error('No hay ID guardado. Elimina la publicación en Meta y confirma manualmente en Studio.');
    if(!/^\d+(?:_\d+)?$/.test(id))throw Error('ID de publicación inválido');
    const token=platform==='Facebook'?creds.FB_PAGE_TOKEN:(connection?.userToken||env.IG_USER_ACCESS_TOKEN||creds.IG_ACCESS_TOKEN);
    if(!token||!available(platform))throw Error('Conecta de nuevo esta red social.');
    const d=await request(graph()+encodeURIComponent(id),{method:'DELETE',headers:{Authorization:'Bearer '+token}});
    if(d?.success!==true)throw Error('Meta no confirmó la eliminación.');
   }
   if(!legacy&&log){const r=await fetch(base+'/rest/v1/jimport_marketing_posts?job=eq.'+encodeURIComponent(b.job)+'&platform=eq.'+platform,{method:'DELETE',headers:privileged});if(!r.ok)throw Error('No se pudo limpiar el historial de envío.');}
   await patch(target,{[statusKey]:legacy?'pending':'not_started',[idKey]:null,...(!legacy?{[prefix+'_published_at']:null}:{}),updated_at:new Date().toISOString()},privileged);
   results[platform]=needs?'Eliminación confirmada':'Sin publicación; envío cancelado';
  }catch(e){errors.push({platform,error:clean(e.providerMessage||e.message,220),manualRequired:true});}
 }
 if(errors.length){
  if(!legacy){const read=await request(target+'&select=facebook_status,instagram_status,status',{headers:sh});const x=read[0];await patch(target,{status:row.status==='archived'?'archived':x.facebook_status==='published'||x.instagram_status==='published'?'partially_published':row.status,last_error:errors.map(e=>e.platform+': '+e.error).join(' · ')},privileged);}
  return res.status(409).json({error:'No se ha reiniciado completamente. Revisa los canales pendientes.',results,errors});
 }
 if(legacy){
  const removed=await fetch(target+'&facebook_status=eq.pending&instagram_status=eq.pending',{method:'DELETE',headers:privileged});if(!removed.ok)throw Error('No se pudo retirar el registro anterior');
 }else{
  const removed=await fetch(target+'&facebook_status=eq.not_started&instagram_status=eq.not_started',{method:'DELETE',headers:{...privileged,Prefer:'return=representation'}});if(!removed.ok||!(await removed.json().catch(()=>[])).length)throw Error('No se pudo eliminar definitivamente la campaña. Actualiza el historial y vuelve a intentar.');
 }
 return res.json({ok:true,results});
}
if(b.action==='recover-facebook-photos'){
 if(!/^[a-f0-9-]{36}$/i.test(b.job||'')||b.confirmedAbsent!==true)return res.status(400).json({error:'Confirma que las fotos no aparecen en Facebook.'});
 const row=(await request(base+'/rest/v1/jimport_ai_campaigns?id=eq.'+encodeURIComponent(b.job)+'&select=*',{headers:sh}))[0];
 if(!row||!['approved','partially_published','published'].includes(row.status)||!/\.mp4$/i.test(row.image_path))return res.status(409).json({error:'Campaña no válida.'});
 const url=base+'/rest/v1/jimport_marketing_posts?job=eq.'+facebookPhotoJob(b.job)+'&platform=eq.Facebook';
 const log=(await request(url+'&select=*',{headers:sh}))[0];
 if(!log)return res.json({ok:true});
 if(log.external_id||!['uncertain','pending','failed'].includes(log.status))return res.status(409).json({error:'No se puede liberar un envío confirmado.'});
 const age=Date.now()-new Date(log.created_at).getTime();
 if(!Number.isFinite(age)||age<900000)return res.status(409).json({error:'Espera 15 minutos desde el intento anterior.'});
 const removed=await fetch(url+'&status=eq.'+log.status+'&created_at=eq.'+encodeURIComponent(log.created_at)+'&external_id=is.null',{method:'DELETE',headers:{...db(),Prefer:'return=representation'}});
 if(!removed.ok||!(await removed.json()).length)return res.status(409).json({error:'El registro cambió. Actualiza los estados.'});
 return res.json({ok:true});
}
if(b.action==='recover-instagram'){
 if(!/^[a-f0-9-]{36}$/i.test(b.job||'')||b.confirmedAbsent!==true)return res.status(400).json({error:'Confirma primero que no existe la publicación en Instagram.'});
 const target=base+'/rest/v1/jimport_ai_campaigns?id=eq.'+encodeURIComponent(b.job);
 const row=(await request(target+'&select=*',{headers:sh}))[0];
 if(!row||!['approved','partially_published'].includes(row.status)||row.instagram_status!=='uncertain')return res.status(409).json({error:'El estado cambió. Actualiza el historial.'});
 const logUrl=base+'/rest/v1/jimport_marketing_posts?job=eq.'+encodeURIComponent(b.job)+'&platform=eq.Instagram';
 const log=(await request(logUrl+'&select=*',{headers:sh}))[0];
 if(log?.status==='published'||log?.external_id)return res.status(409).json({error:'Existe un envío confirmado. Actualiza el historial; no se repetirá.'});
 if(Date.now()-new Date(log?.created_at||row.updated_at).getTime()<900000)return res.status(409).json({error:'Espera 15 minutos desde el último intento y revisa Instagram.'});
 const headers=db();
 if(log){const removed=await fetch(logUrl+'&status=eq.'+log.status,{method:'DELETE',headers:{...headers,Prefer:'return=representation'}});if(!removed.ok||!(await removed.json()).length)throw Error('No se pudo liberar el intento anterior.');}
 const updated=await fetch(target+'&instagram_status=eq.uncertain',{method:'PATCH',headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({instagram_status:'ready',last_error:null,updated_at:new Date().toISOString()})});
 if(!updated.ok||!(await updated.json()).length)throw Error('No se pudo restablecer Instagram.');
 return res.json({ok:true});
}
if(b.action==='instagram-continue'){
 const p='Instagram';
 if(!available(p))return res.status(400).json({error:'Instagram no configurado'});
 const sign=v=>crypto.createHmac('sha256',env.SUPABASE_SERVICE_ROLE_KEY).update(v).digest('hex');
 const [encoded,sig]=String(b.ticket||'').split('.');
 if(!encoded||!sig||sig!==sign(encoded))return res.status(400).json({error:'Solicitud de procesamiento inválida'});
 const ticket=JSON.parse(Buffer.from(encoded,'base64url').toString());
 if(ticket.job!==b.job||ticket.expires<Date.now()||ticket.ig!==String(creds.IG_USER_ID))return res.status(400).json({error:'La sesión de procesamiento expiró. Verifica Instagram antes de reintentar.',uncertain:true});
 const logUrl=base+'/rest/v1/jimport_marketing_posts?job=eq.'+encodeURIComponent(ticket.job)+'&platform=eq.Instagram';
 const log=(await request(logUrl+'&select=*',{headers:sh}))[0];
 if(log?.status==='published')return res.json({id:log.external_id,logged:true});
 if(!log||log.status!=='pending'||log.created_at!==ticket.created)return res.status(409).json({error:'El envío ya cambió de estado. Verifica Instagram.',uncertain:true});
 const signed=next=>{const x=Buffer.from(JSON.stringify(next)).toString('base64url');return x+'.'+sign(x);};
 const ids=ticket.parent?[ticket.parent]:ticket.children;
 const statuses=await Promise.all(ids.map(id=>request(graph()+encodeURIComponent(id)+'?'+new URLSearchParams({fields:'status_code,status',access_token:creds.IG_ACCESS_TOKEN}))));
 if(statuses.some(x=>['ERROR','EXPIRED'].includes(x.status_code))){
  const d=await fetch(logUrl+'&status=eq.pending&created_at=eq.'+encodeURIComponent(log.created_at),{method:'DELETE',headers:{...db(),Prefer:'return=representation'}});
  if(!d.ok||!(await d.json()).length)return res.status(409).json({error:'No se pudo liberar el envío. Verifica Instagram.',uncertain:true});
  return res.status(422).json({error:'Meta rechazó un archivo: '+clean(statuses.find(x=>['ERROR','EXPIRED'].includes(x.status_code))?.status||'ERROR',180),retryable:true});
 }
 if(!statuses.every(x=>x.status_code==='FINISHED'))return res.json({processing:true,ticket:b.ticket,stage:ticket.parent?'carrusel':'archivos',readyCount:ticket.parent?ticket.children.length:statuses.filter(x=>x.status_code==='FINISHED').length,totalCount:ticket.children.length});
 if(!ticket.parent){
  const parent=await postForm(graph()+encodeURIComponent(creds.IG_USER_ID)+'/media',{media_type:'CAROUSEL',children:ticket.children.join(','),caption:log.caption,access_token:creds.IG_ACCESS_TOKEN});
  if(!parent.id)throw Error('Instagram no devolvió el contenedor del carrusel');
  return res.json({processing:true,ticket:signed({...ticket,parent:String(parent.id)}),stage:'carrusel',readyCount:ticket.children.length,totalCount:ticket.children.length});
 }
 const lock=await fetch(logUrl+'&status=eq.pending&created_at=eq.'+encodeURIComponent(log.created_at),{method:'PATCH',headers:{...db(),Prefer:'return=representation'},body:JSON.stringify({status:'uncertain'})});
 if(!lock.ok||!(await lock.json()).length)return res.status(409).json({error:'Otro envío está en curso. Verifica Instagram.',uncertain:true});
 try{
  const result=await postForm(graph()+encodeURIComponent(creds.IG_USER_ID)+'/media_publish',{creation_id:ticket.parent,access_token:creds.IG_ACCESS_TOKEN});
  if(!result.id)throw Error('Instagram no devolvió el ID');
  const saved=await fetch(logUrl,{method:'PATCH',headers:db(),body:JSON.stringify({status:'published',external_id:String(result.id)})});
  return res.json({id:String(result.id),logged:saved.ok});
 }catch(e){return res.status(502).json({error:'No se confirmó la publicación: '+clean(e.providerMessage||e.message,180),uncertain:true});}
}
if(b.action==='publish'){
 const p=b.platform;
 if(!platforms.includes(p)||!available(p))return res.status(400).json({error:p==='Instagram'?'Instagram no tiene una autorización de publicación disponible. Falta el identificador, token o versión de API en el servidor. Conserva la conexión existente.':'Plataforma no configurada'});
 if(!/^[a-f0-9-]{36}$/i.test(b.job||''))return res.status(400).json({error:'Identificador inválido'});
 const caption=clean(b.caption,p==='Telegram'?1024:2200).trim();
 if(!caption)return res.status(400).json({error:'La descripción está vacía'});
 const media=Array.isArray(b.media)?b.media:(Array.isArray(b.images)?b.images.map(url=>({type:'image',url})):[]);
 if(p==='Facebook'||p==='Instagram'){
  const singleVideo=media.length===1&&media[0]?.type==='video';
  const fbVideo=p==='Facebook'&&singleVideo;
  if(media.length<1||media.length>10)return res.status(400).json({error:'La publicación debe tener entre 1 y 10 archivos'});
  if(p==='Facebook'&&!fbVideo&&media.some(item=>item?.type==='video'))return res.status(400).json({error:'Este flujo de Facebook admite carruseles de fotos. Publica los videos en Instagram o quítalos para Facebook.'});
  for(const item of media){
   if(!item||!['image','video'].includes(item.type)||typeof item.url!=='string')return res.status(400).json({error:'Hay una diapositiva con tipo o URL inválidos'});
   let u;
   try{u=new URL(item.url);}catch{return res.status(400).json({error:'Una diapositiva del carrusel tiene una URL inválida'});}
   const validImage=item.type==='image'&&/\.jpg$/i.test(u.pathname);
   const validVideo=item.type==='video'&&/\.mp4$/i.test(u.pathname);
   if(u.protocol!=='https:'||u.hostname!=='jzthabpvevvustttlreb.supabase.co'||
      !u.pathname.startsWith('/storage/v1/object/public/jimport-ai-campaigns/')||(!validImage&&!validVideo)){
    return res.status(400).json({error:'Las diapositivas deben ser JPG o MP4 públicos guardados en la biblioteca de JIMPORT'});
   }
  }
 }else if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.image||'')||b.image.length>3500000){
  return res.status(400).json({error:'Texto o imagen JPG inválidos (máximo 2.6 MB)'});
 }
 const bytes=p==='Telegram'?Buffer.from(b.image.split(',')[1],'base64'):null;
 if(p==='Telegram'&&(bytes[0]!==255||bytes[1]!==216))return res.status(400).json({error:'JPG inválido'});
 let logJob=b.job;
 if(b.variant==='photos'){
  if(p!=='Facebook'||!media.length||media.some(x=>x.type!=='image'))return res.status(400).json({error:'La publicación adicional requiere solo fotos de Facebook'});
  const rows=await request(base+'/rest/v1/jimport_ai_campaigns?id=eq.'+encodeURIComponent(b.job)+'&select=status,image_path',{headers:sh});
  if(!rows[0]||!['approved','partially_published','published'].includes(rows[0].status)||!/\.mp4$/i.test(rows[0].image_path))return res.status(400).json({error:'Requiere una campaña de video aprobada'});
  logJob=facebookPhotoJob(b.job);
 }
 let carouselDestination=null;
 if(b.format==='link-carousel'){
  if(p!=='Facebook'||media.length>5||media.some(x=>x.type!=='image'))return res.status(400).json({error:'El carrusel de enlaces admite hasta cinco fotos de Facebook.'});
  const rows=await request(base+'/rest/v1/jimport_ai_campaign_items?campaign_id=eq.'+encodeURIComponent(b.job)+'&select=product_url,title_snapshot&order=position.asc&limit=1',{headers:sh});
  try{const u=new URL(rows[0]?.product_url);if(u.protocol!=='https:'||u.hostname!=='jimport-web.vercel.app')throw Error();carouselDestination=u.href;}catch{return res.status(400).json({error:'No se encontró un enlace válido al producto de JIMPORT.'});}
 }
 const logTable=base+'/rest/v1/jimport_marketing_posts';
 const claim=await fetch(logTable,{method:'POST',headers:{...sh,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({job:logJob,platform:p,status:'pending',caption})});
 if(claim.status===409)return res.status(409).json({error:'Este envío ya fue registrado; consulta el historial antes de repetir'});
 if(!claim.ok)return res.status(503).json({error:'No se pudo registrar el envío. Comprueba la tabla de publicaciones de Marketing IA'});
 const update=async(status,external_id)=>{
  const r=await fetch(logTable+'?job=eq.'+encodeURIComponent(logJob)+'&platform=eq.'+encodeURIComponent(p),{
   method:'PATCH',headers:{...sh,'Content-Type':'application/json'},
   body:JSON.stringify({status,external_id})
  });
  return r.ok;
 };
 const removeClaim=async()=>fetch(logTable+'?job=eq.'+encodeURIComponent(logJob)+'&platform=eq.'+encodeURIComponent(p),{method:'DELETE',headers:db()}).catch(()=>null);
 let id=null,publishStarted=false;
 try{
  const graphRoot=graph();
  if(p==='Facebook'&&media.length===1&&media[0].type==='video'){
   publishStarted=true;
   const result=await postForm(graphRoot+encodeURIComponent(creds.FB_PAGE_ID)+'/videos',{file_url:media[0].url,description:caption,published:'true',access_token:creds.FB_PAGE_TOKEN});
   id=result.id;
  }else if(p==='Facebook'){
   const photoIds=[];
   for(const item of media){
    const uploaded=await postForm(graphRoot+encodeURIComponent(creds.FB_PAGE_ID)+'/photos',{
     url:item.url,published:'false',access_token:creds.FB_PAGE_TOKEN
    });
    if(!uploaded.id)throw Error('Facebook no devolvió el identificador de una diapositiva');
    photoIds.push(String(uploaded.id));
   }
   const fields={message:carouselDestination&&!caption.includes(carouselDestination)?caption+'\n\n'+carouselDestination:caption,access_token:creds.FB_PAGE_TOKEN};
   photoIds.forEach((photoId,index)=>{fields['attached_media['+index+']']=JSON.stringify({media_fbid:photoId});});
   publishStarted=true;
   const postResult=await postForm(graphRoot+encodeURIComponent(creds.FB_PAGE_ID)+'/feed',fields);
   id=postResult.id;
  }else if(p==='Instagram'&&media.length===1&&media[0].type==='video'){
   const reel=await postForm(graphRoot+encodeURIComponent(creds.IG_USER_ID)+'/media',{media_type:'REELS',video_url:media[0].url,caption,share_to_feed:'true',access_token:creds.IG_ACCESS_TOKEN});
   if(!reel.id)throw Error('Instagram no devolvió el contenedor del Reel');
   await waitForInstagramMedia(reel.id,creds.IG_ACCESS_TOKEN,true);
   publishStarted=true;
   const result=await postForm(graphRoot+encodeURIComponent(creds.IG_USER_ID)+'/media_publish',{creation_id:reel.id,access_token:creds.IG_ACCESS_TOKEN});id=result.id;
  }else if(p==='Instagram'&&media.length===1&&media[0].type==='image'){
   const image=await postForm(graphRoot+encodeURIComponent(creds.IG_USER_ID)+'/media',{image_url:media[0].url,caption,access_token:creds.IG_ACCESS_TOKEN});
   if(!image.id)throw Error('Instagram no devolvió el contenedor de la imagen');
   await waitForInstagramMedia(image.id,creds.IG_ACCESS_TOKEN);
   publishStarted=true;
   const result=await postForm(graphRoot+encodeURIComponent(creds.IG_USER_ID)+'/media_publish',{creation_id:image.id,access_token:creds.IG_ACCESS_TOKEN});id=result.id;
  }else if(p==='Instagram'){
   const childIds=await Promise.all(media.map(async item=>{
    const params=item.type==='video'
     ?{video_url:item.url,media_type:'VIDEO',is_carousel_item:'true',access_token:creds.IG_ACCESS_TOKEN}
     :{image_url:item.url,is_carousel_item:'true',access_token:creds.IG_ACCESS_TOKEN};
    const child=await postForm(graphRoot+encodeURIComponent(creds.IG_USER_ID)+'/media',params);
    if(!child.id)throw Error('Instagram no devolvió el contenedor de una diapositiva');
    return String(child.id);
   }));
   const log=(await request(logTable+'?job=eq.'+encodeURIComponent(logJob)+'&platform=eq.Instagram&select=created_at',{headers:sh}))[0];
   if(!log)throw Error('No se pudo recuperar el registro del carrusel');
   const encoded=Buffer.from(JSON.stringify({job:b.job,ig:String(creds.IG_USER_ID),children:childIds,created:log.created_at,expires:Date.now()+600000})).toString('base64url');
   const sig=crypto.createHmac('sha256',env.SUPABASE_SERVICE_ROLE_KEY).update(encoded).digest('hex');
   return res.json({processing:true,ticket:encoded+'.'+sig,stage:'archivos',readyCount:0,totalCount:childIds.length});
  }else{
   const form=new FormData();
   form.append('chat_id',env.TELEGRAM_CHAT_ID);form.append('caption',caption);
   form.append('photo',new Blob([bytes],{type:'image/jpeg'}),'jimport.jpg');
   publishStarted=true;
   const result=await request('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/sendPhoto',{method:'POST',body:form});
   id=result.result?.message_id;
  }
  if(!id)throw Error('La plataforma no devolvió un identificador de publicación');
 }catch(error){
  const detail=clean(error.providerMessage||error.message||'Error desconocido',180);
  const permissionFailure=error.service==='meta'&&([10,200,190].includes(Number(error.providerCode))||/permission/i.test(detail));
  console.warn('Publication failed',p,b.job,detail,error.httpStatus||'',error.providerCode||'',publishStarted?'publishing':'preparing');
  if(publishStarted)await update('uncertain',null).catch(()=>{});
  else await removeClaim();
  return res.status(502).json({error:'No se pudo completar el carrusel: '+detail+(publishStarted?' Comprueba la red social antes de volver a intentarlo.':(permissionFailure?' Pulsa Conectar Meta, autoriza los permisos y vuelve a publicar.':' Puedes corregirlo y volver a publicar.')),retryable:!publishStarted,uncertain:publishStarted});
 }
 const logged=await update('published',String(id)).catch(()=>false);
 return res.json({id:String(id),logged,mediaCount:media.length});
}
if(b.action==='history'){const d=await request(base+'/rest/v1/jimport_marketing_posts?select=job,platform,status,external_id,created_at&order=created_at.desc&limit=50',{headers:sh});return res.json({history:d});}return res.status(400).json({error:'Acción desconocida'});
}catch(e){return res.status(502).json({error:clean(e.message,200)});}};