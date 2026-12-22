'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const handler=require('../api/marketing-ai');
Object.assign(process.env,{META_GRAPH_VERSION:'v27.0',FB_PAGE_ID:'123',FB_PAGE_TOKEN:'fake-fb',IG_USER_ID:'456',IG_ACCESS_TOKEN:'fake-ig'});
delete process.env.META_APP_ID;
const id='12345678-1234-1234-1234-123456789abc';
const job=crypto.createHash('sha256').update('jimport:catalog-social-v1:'+id+':0').digest('hex').slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
const url='https://jzthabpvevvustttlreb.supabase.co/storage/v1/object/public/jimport-ai-campaigns/bulk-social-v1/'+id+'/'+'a'.repeat(64)+'.jpg';
let history=null,prior=[],photoCalls=0,feedCalls=0,admin=true;
function json(x,code=200){return new Response(JSON.stringify(x),{status:code});}
global.fetch=async(input,opts={})=>{
 const u=new URL(String(input)),p=u.pathname,method=opts.method||'GET';
 if(p.endsWith('/rpc/jimport_is_admin'))return json(admin);
 if(p.endsWith('/123'))return json({id:'123',name:'Página de prueba'});
 if(p.endsWith('/456'))return json({id:'456',username:'test'});
 if(p.endsWith('/content_publishing_limit'))return json({data:[{quota_usage:3,config:{quota_total:100}}]});
 if(p.endsWith('/products'))return json([{id,active:true}]);
 if(p.endsWith('/jimport_ai_campaigns'))return json(prior);
 if(p.endsWith('/jimport_social_queue'))return json([]);
 if(p.endsWith('/jimport_marketing_posts')){
  if(method==='GET')return json(history?[history]:[]);
  if(method==='POST'){history={status:'pending',external_id:null};return json({},201);}
  if(method==='PATCH'){history={...history,...JSON.parse(opts.body)};return json({});}
 }
 if(p.endsWith('/photos')){assert.equal(opts.body.get('published'),'false');photoCalls++;return json({id:String(999+photoCalls)});}
 if(p.endsWith('/feed')){feedCalls++;assert.equal(JSON.parse(opts.body.get('attached_media[0]')).media_fbid,'1000');assert.equal(JSON.parse(opts.body.get('attached_media[1]')).media_fbid,'1001');return json({id:'123_789'});}
 throw Error('unexpected '+p+' '+method);
};
async function call(body){let res={code:200,setHeader(){},status(n){this.code=n;return this},json(d){this.data=d;return this}};await handler({method:'POST',headers:{authorization:'Bearer fake'},body},res);return res;}
(async()=>{
 let r=await call({action:'catalog-bulk-status'});assert.equal(r.data.networks.Facebook.ready,true);assert.equal(r.data.networks.Instagram.remaining,97);
 const payload={action:'catalog-bulk-publish',platform:'Facebook',productId:id,part:0,job,caption:'Producto de prueba',media:[{type:'image',url},{type:'image',url:url.replace('a'.repeat(64),'b'.repeat(64))}]};
 r=await call({...payload,job:'invalid'});assert.equal(r.code,400);
 r=await call({...payload,media:[{type:'image',url:'https://example.org/evil.jpg'}]});assert.equal(r.code,400);assert.equal(feedCalls,0);
 prior=[{id:'prior',facebook_status:'published'}];r=await call({...payload});assert.equal(r.data.skipped,true);prior=[];
 r=await call({...payload});assert.equal(r.data.id,'123_789');assert.equal(r.data.logged,true);assert.equal(photoCalls,2);assert.equal(feedCalls,1);
 r=await call({...payload});assert.equal(r.data.skipped,true);assert.equal(feedCalls,1);
 admin=false;r=await call({action:'catalog-bulk-status'});assert.equal(r.code,403);
 console.log('Pruebas de conexión, cupo, autenticación, validación de fotos, publicación multiphoto y prevención de duplicados OK (HTTP simulado).');
})().catch(e=>{console.error(e);process.exitCode=1});