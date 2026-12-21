const assert=require('node:assert/strict');
const handler=require('../api/mercadolibre/callback.js');
const origin='https://jimport-web.vercel.app';
const calls=[];
global.fetch=async(url,opts={})=>{
 calls.push([String(url),opts.method||'GET']);
 if(url.endsWith('/auth/v1/user'))return new Response(JSON.stringify({id:'admin-1'}));
 if(url.endsWith('/rpc/jimport_is_admin'))return new Response('true');
 if(url.endsWith('/items/validate'))return new Response(JSON.stringify({ok:true}));
 throw Error('Unexpected request');
};
async function post(action, extra={}, headers={}){
 const res={headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(j){this.body=j;return this},end(){}};
 await handler({method:'POST',headers:{origin,authorization:'Bearer test',...headers},body:{action,...extra}},res);return res;
}
(async()=>{
 delete process.env.JIMPORT_ML_CLIENT_SECRET;
 assert.equal((await post('status')).body.configured,false);
 assert.equal((await post('status',{}, {origin:'https://evil.example'})).statusCode,403);
 assert.equal((await post('status',{}, {authorization:''})).statusCode,401);
 assert.equal((await post('connect')).statusCode,503);
 process.env.JIMPORT_ML_CLIENT_SECRET='fake-test-only-secret';
 const c=await post('connect');
 assert.equal(c.statusCode,200);
 assert.equal(new URL(c.body.url).searchParams.get('code_challenge_method'),'S256');
 assert.match(c.headers['Set-Cookie'][0],/HttpOnly; Secure; SameSite=Lax/);
 const {seal,unseal}=handler._test;
 const s=seal({uid:'admin-1',access:'fake',refresh:'fake',expiry:Date.now()+300000});
 assert.equal(unseal(s).uid,'admin-1');
 assert.equal(unseal(s.slice(0,-10)),null);
 assert.equal((await post('publish',{}, {cookie:'jml_session='+s})).statusCode,403);
 assert.equal((await post('validate',{payload:{}},{cookie:'jml_session='+s})).statusCode,400);
 const p={title:'Cable de prueba',category_id:'MEC123',listing_type_id:'gold_special',price:10,available_quantity:1,pictures:[{source:'https://example.org/1.png'}]};
 assert.equal((await post('validate',{payload:p},{cookie:'jml_session='+s})).body.valid,true);
 assert.equal(calls.some(([url])=>url.endsWith('/items')),false);
 assert.equal(calls.some(([url,method])=>url.includes('/rest/v1/products')&&method!=='GET'),false);
 console.log('12 comprobaciones OK; llamadas a API simuladas; ninguna publicación.');
})().catch(e=>{console.error(e);process.exit(1)});
