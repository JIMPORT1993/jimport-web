'use strict';
const assert=require('node:assert/strict');
const ai=require('../lib/social-ai-caption.cjs');
const tr=require('../lib/social-ai-tracking.cjs');
const id='12345678-1234-1234-1234-123456789abc',id2='87654321-4321-4321-4321-cba987654321',job=ai.job(id,0),time=new Date(Date.now()-3600000).toISOString();
let released=[],incomplete=false,records=[{job,platform:'Facebook',status:'published',external_id:'123_789',created_at:time},{job,platform:'Instagram',status:'published',external_id:'456789',created_at:time},{job:ai.job(id2,0),platform:'Instagram',status:'uncertain',external_id:null,created_at:time}];
const ctx={base:'https://test.supabase.co',graph:()=> 'https://graph.facebook.com/v27.0/',creds:{FB_PAGE_ID:'123',FB_PAGE_TOKEN:'fb',IG_USER_ID:'456',IG_ACCESS_TOKEN:'ig'},db:()=>({apikey:'test'}),request:async()=>records,post:async(url,body)=>{released.push(body);return true;}};
const json=(x,code=200)=>new Response(JSON.stringify(x),{status:code});
global.fetch=async(input,opts)=>{
 const u=new URL(input),p=u.pathname;
 assert.ok(opts.headers.Authorization.startsWith('Bearer '));
 if(p.endsWith('/123'))return json({id:'123'});
 if(p.endsWith('/456'))return json({id:'456'});
 if(p.endsWith('/published_posts'))return json({data:[{id:'123_789'}]});
 if(p.endsWith('/media'))return incomplete?json({data:[],paging:{next:'https://graph.facebook.com/next'}}):json({data:[]});
 throw Error('unexpected '+p);
};
const tasks=[{productId:id,part:0},{productId:id2,part:0}];
const find=(x,p,n)=>x.entries.find(e=>e.productId===p&&e.platform===n);
(async()=>{
 let r=await tr.tracks(ctx,tasks,false);assert.equal(find(r,id,'Facebook').state,'published');assert.equal(find(r,id,'Instagram').state,'missing');assert.equal(find(r,id2,'Facebook').state,'pending');assert.equal(find(r,id2,'Instagram').state,'review');assert.equal(released.length,0);
 incomplete=true;r=await tr.tracks(ctx,tasks,true);assert.equal(find(r,id,'Instagram').state,'unverified');assert.equal(released.length,0);
 incomplete=false;r=await tr.tracks(ctx,tasks,true);assert.equal(r.released.Instagram,1);assert.equal(find(r,id,'Instagram').state,'pending');assert.equal(released.length,1);assert.equal(released[0].p_external_id,'456789');
 records[1].created_at=new Date().toISOString();released=[];r=await tr.tracks(ctx,tasks,true);assert.equal(find(r,id,'Instagram').state,'review');assert.equal(released.length,0);
 assert.throws(()=>tr.normalize([{productId:'bad',part:0}]));
 console.log('OK: tracking, paginación incompleta, ausencia confirmada, recuperación aislada, pendientes y envíos recientes (HTTP simulado).');
})().catch(e=>{console.error(e);process.exit(1);});
