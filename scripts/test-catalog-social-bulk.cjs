'use strict';
const assert=require('node:assert/strict');
const ai=require('../lib/social-ai-caption.cjs');
const handler=require('../api/marketing-ai.js');
const id='12345678-1234-1234-1234-123456789abc',job=ai.job(id,0),url='https://jzthabpvevvustttlreb.supabase.co/storage/v1/object/public/jimport-ai-campaigns/bulk-social-v1/'+id+'/'+'a'.repeat(64)+'.jpg';
const record={id,active:true,name:'UGREEN Cargador 65W $25',brand:'UGREEN',model:'CD244',category:'Cargadores',description:'Potencia 65W. Dos puertos USB-C. Precio $25. Compatible con dispositivos USB-C.'};
Object.assign(process.env,{META_GRAPH_VERSION:'v27.0',FB_PAGE_ID:'123',FB_PAGE_TOKEN:'fake-fb',IG_USER_ID:'456',IG_ACCESS_TOKEN:'fake-ig',GEMINI_API_KEY:'fake-gemini',SUPABASE_SERVICE_ROLE_KEY:'fake-service'});
delete process.env.META_APP_ID;
let history=null,cache=null,aiCalls=0,feedCalls=0,photoCalls=0,admin=true,aiRateLimit=false;
const json=(x,code=200)=>new Response(JSON.stringify(x),{status:code});
global.fetch=async(input,opts={})=>{
 const u=new URL(String(input)),p=u.pathname,m=opts.method||'GET';
 if(p.endsWith('/rpc/jimport_is_admin'))return json(admin);
 if(p.endsWith('/123'))return json({id:'123',name:'Página de prueba'});
 if(p.endsWith('/456'))return json({id:'456',username:'test'});
 if(p.endsWith('/content_publishing_limit'))return json({data:[{quota_usage:3,config:{quota_total:100}}]});
 if(p.endsWith('/products'))return json([record]);
 if(p.endsWith('/jimport_social_ai_captions')){
  assert.equal(opts.headers.apikey,'fake-service');
  if(m==='GET')return json(cache?[cache]:[]);
  if(m==='POST'){cache=JSON.parse(opts.body)[0];return json({});}
 }
 if(u.hostname==='generativelanguage.googleapis.com'){
  aiCalls++;if(aiRateLimit)return json({},429);
  const prompt=JSON.parse(opts.body).contents[0].parts[0].text;assert.ok(!prompt.includes('$25'));assert.equal(opts.headers['x-goog-api-key'],'fake-gemini');
  return json({candidates:[{content:{parts:[{text:JSON.stringify({items:[{id,hook:'¡Carga con estilo!',intro:'Disfruta de la potencia de 65W para tus dispositivos USB-C.',benefits:['Dos puertos USB-C','Potencia de 200W','Precio $10']}]})}]}}]});
 }
 if(p.endsWith('/jimport_marketing_posts')){
  if(m==='GET')return json(history?[history]:[]);
  if(m==='POST'){const b=JSON.parse(opts.body);assert.equal(b.job,job);assert.ok(b.caption.includes('⚡'));assert.ok(!ai.money(b.caption));assert.ok(!b.caption.includes('200W'));assert.ok(b.caption.includes('0992649832'));assert.ok(b.caption.includes('https://wa.me/593992649832'));assert.ok(b.caption.includes('https://jimport-web.vercel.app/'));assert.ok(b.caption.includes('?producto='+id));assert.ok(b.caption.length<=2200);history={status:'pending',external_id:null,caption:b.caption};return json({},201);}
  if(m==='PATCH'){history={...history,...JSON.parse(opts.body)};return json({});}
 }
 if(p.endsWith('/photos')){assert.equal(opts.body.get('published'),'false');photoCalls++;return json({id:String(999+photoCalls)});}
 if(p.endsWith('/feed')){feedCalls++;assert.ok(opts.body.get('message').includes('¡Carga con estilo!'));assert.ok(!opts.body.get('message').includes('$'));return json({id:'123_789'});}
 throw Error('unexpected '+p+' '+m);
};
async function call(body){const res={code:200,setHeader(){},status(n){this.code=n;return this},json(d){this.data=d;return this}};await handler({method:'POST',headers:{authorization:'Bearer fake'},body},res);return res;}
(async()=>{
 let r=await call({action:'catalog-bulk-status'});assert.equal(r.data.aiConfigured,true);assert.equal(r.data.networks.Instagram.remaining,97);
 const oldPayload={action:'catalog-bulk-publish',platform:'Facebook',productId:id,part:0,job,caption:'Precio $25',media:[{type:'image',url}]};
 r=await call({...oldPayload});assert.equal(r.code,409);assert.equal(feedCalls,0);
 const payload={...oldPayload,generation:'ai-v2',parts:1};
 r=await call({...payload});assert.equal(r.code,409);assert.equal(feedCalls,0);
 aiRateLimit=true;r=await call({action:'catalog-bulk-captions',productIds:[id]});assert.equal(r.code,429);aiRateLimit=false;
 r=await call({action:'catalog-bulk-captions',productIds:[id]});assert.ok(r.data.results[id].body.includes('65W'));assert.ok(!ai.money(r.data.results[id].body));assert.ok(!r.data.results[id].body.includes('200W'));assert.equal(aiCalls,2);
 r=await call({action:'catalog-bulk-captions',productIds:[id]});assert.equal(r.data.results[id].cached,true);assert.equal(aiCalls,2);
 r=await call({...payload,job:'bad'});assert.equal(r.code,400);
 r=await call({...payload});assert.equal(r.data.id,'123_789');assert.equal(r.data.logged,true);assert.equal(feedCalls,1);assert.equal(photoCalls,1);
 r=await call({...payload});assert.equal(r.data.skipped,true);assert.equal(feedCalls,1);
 admin=false;r=await call({action:'catalog-bulk-captions',productIds:[id]});assert.equal(r.code,403);
 console.log('OK: Gemini simulado, ausencia de precios y datos numéricos inventados, cuota, caché, versión nueva/antigua, publicación y duplicados.');
})().catch(e=>{console.error(e);process.exitCode=1});
