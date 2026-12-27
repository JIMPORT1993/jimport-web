const assert = require('node:assert/strict');
const fs = require('node:fs');
const handler = require('../api/sitemap.js');
const {renderProductPage,validId} = require('../lib/seo-product.cjs');
const template = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const id='13062d25-85fc-4d9a-b0bb-f424701e2a15';
const product={id,name:'Cargador <especial> & cable',brand:'UGREEN',description:'Prueba </script> & descripción',image_url:'https://example.com/product.png',active:true};
const input=renderProductPage(product,template);
assert.equal((input.match(/rel="canonical"/g)||[]).length,1);
assert(input.includes('href="https://jimport-web.vercel.app/?producto='+id+'"'));
assert(input.includes('<title>Cargador &amp; cable | UGREEN | JIMPORT Ecuador</title>'));
assert(input.includes('id="jimportSeoProduct"'));
const data=JSON.parse(input.match(/id="jimportProductSchema" type="application\/ld\+json">([^<]*)<\/script>/)[1]);
assert.equal(data.url,'https://jimport-web.vercel.app/?producto='+id);
assert.equal(data['@type'],'Product');
assert(input.includes('property="og:url" content="'+data.url+'"'));
assert(!validId('not-a-product'));
assert(template.includes('<link rel="canonical" href="https://jimport-web.vercel.app/">'));
function invoke(query, method='GET'){
  return new Promise((resolve,reject)=>{
    const result={headers:{},status:200,body:''};
    const res={setHeader(k,v){result.headers[k]=v},status(code){result.status=code;return this},send(body){result.body=body;resolve(result)},end(){resolve(result)}};
    Promise.resolve(handler({method,query},res)).catch(reject);
  });
}
(async()=>{
  const original=global.fetch;
  try {
    global.fetch=async url=>{const u=new URL(url);return {ok:true,json:async()=>u.searchParams.has('id')?[product]:[product,{...product,id:'170011d7-41fa-4b86-a489-5e5d9a1c8991',active:false},product]}};
    let r=await invoke({jimport_seo:'product',producto:id,utm_source:'test'});
    assert.equal(r.status,200); assert(r.body.includes(data.url));assert(!r.body.match(/rel="canonical"[^>]+utm_source/));
    r=await invoke({});assert.equal(r.status,200);assert.equal((r.body.match(/<loc>/g)||[]).length,2);
    r=await invoke({jimport_seo:'product',producto:'bad'});assert.equal(r.status,404);
    r=await invoke({jimport_seo:'product',producto:id},'HEAD');assert.equal(r.status,200);assert.equal(r.body,'');
    global.fetch=async()=>({ok:true,json:async()=>[{...product,active:false}]});
    r=await invoke({jimport_seo:'product',producto:id});assert.equal(r.status,404);
    global.fetch=async()=>({ok:false,status:500});
    r=await invoke({jimport_seo:'product',producto:id});assert.equal(r.status,503);
    console.log('SEO: canonical, Open Graph, JSON-LD, sitemap, HEAD, 404 y 503 OK');
  } finally { global.fetch=original; }
})().catch(e=>{console.error(e);process.exitCode=1});
