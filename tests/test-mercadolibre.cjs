'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
process.env.JIMPORT_ML_CLIENT_SECRET='test-only';
process.env.JIMPORT_ML_ENCRYPTION_KEY='test-encryption';
process.env.SUPABASE_SERVICE_ROLE_KEY='fake';
process.env.VERCEL_ENV='production';
delete process.env.JIMPORT_ML_LIVE;
const handler=require('../lib/mercadolibre.cjs');
const {seal,unseal,prepare,photoUrls,live,knownAttributes,commercialDescription,validGTIN,gtinFromLink,definitivelyRejected}=handler._test;
const uid='00000000-0000-4000-8000-000000000001',id='00000000-0000-4000-8000-000000000002';
const product={id,name:'Test only',brand:'UGREEN',model:'CD123',active:true,price:10,quantity:2,image_url:'https://example.com/1.jpg',gallery_images:[{url:'https://example.com/2.jpg'},'https://example.com/1.jpg']};
const input={category_id:'MEC123',listing_type_id:'free',price:10,available_quantity:2,attributes:[]};
assert.equal(photoUrls(product).length,2);assert.equal(validGTIN('4006381333931'),'4006381333931');assert.equal(validGTIN('4006381333932'),null);assert.equal(gtinFromLink({barcode:'invalid',barcode2:'4006381333931'}),'4006381333931');assert.ok(prepare({...product,gtin:'4006381333931'},input).attributes.some(a=>a.id==='GTIN'&&a.value_name==='4006381333931'));assert.ok(commercialDescription({...product,description:'Carga rápida\nWhatsApp 0992649832\nhttps://jimport-web.vercel.app'}).includes('Carga rápida'));assert.ok(!commercialDescription({...product,description:'Whatsapp 0992649832'}).includes('0992649832'));assert.deepEqual(knownAttributes(product,[{id:'BRAND',value_type:'list',values:[{id:'1',name:'ugreen'}]},{id:'MODEL',value_type:'string'},{id:'GTIN',value_type:'string'}]),[{id:'BRAND',value_id:'1'},{id:'MODEL',value_name:'CD123'}]);
const type={id:'CONNECTOR_TYPE',value_type:'list',values:[{id:'c',name:'USB Tipo C'},{id:'a',name:'USB-A'},{id:'both',name:'USB-A y USB-C'}]};
assert.deepEqual(knownAttributes({...product,name:'Cargador 45W',description:'Incluye un puerto USB-C.'},[type]),[{id:'CONNECTOR_TYPE',value_id:'c'}]);
assert.deepEqual(knownAttributes({...product,name:'Cargador 65W',description:'2 puertos USB C y 1 puerto USB A'},[type]),[{id:'CONNECTOR_TYPE',value_id:'both'}]);
assert.deepEqual(knownAttributes({...product,name:'Cargador 45W',description:'Compatible con dispositivos USB-C'},[type]),[]);
assert.deepEqual(knownAttributes({...product,name:'Cable USB-C a Lightning'},[{...type,id:'INPUT_CONNECTOR'},{id:'OUTPUT_CONNECTOR',value_type:'list',values:[{id:'l',name:'Lightning'}]},{id:'CABLE_AND_ADAPTER_TYPE',value_type:'list',values:[{id:'cable',name:'Cable'}]}]),[{id:'INPUT_CONNECTOR',value_id:'c'},{id:'OUTPUT_CONNECTOR',value_id:'l'},{id:'CABLE_AND_ADAPTER_TYPE',value_id:'cable'}]);
assert.deepEqual(knownAttributes({...product,name:'Cable USB-C'},[{...type,id:'INPUT_CONNECTOR'}]),[]);
assert.deepEqual(knownAttributes({...product,name:'Teclado modelo por confirmar'},[{id:'PART_NUMBER',value_type:'string'}]),[]);
assert.equal(prepare(product,input).available_quantity,1);assert.equal(prepare(product,input).family_name,'Test only');assert.equal('title' in prepare(product,input),false);assert.equal(prepare(product,input).attributes.find(a=>a.id==='SELLER_SKU').value_name,'JIMPORT-'+id);
assert.throws(()=>prepare(product,{...input,available_quantity:3}));
assert.throws(()=>prepare(product,{...input,category_id:'MLA12'}));
assert.equal(live(),false);
assert.deepEqual(unseal(seal({a:1})),{a:1});
assert.equal(unseal('invalid'),null);
let calls=[],seller='123',token={seller,nickname:'Demo',access:'mock',refresh:'mockrefresh',expiry:Date.now()+600000},row=null,found=false,timeout=false,fee=0,activeCount=0,quotaError=false;
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status});
global.fetch=async(url,opt={})=>{
 const u=new URL(url);calls.push([u.pathname,opt.method||'GET']);
 const data=opt.body&&typeof opt.body==='string'?JSON.parse(opt.body):null;
 if(u.pathname==='/auth/v1/user')return reply({id:uid});
 if(u.pathname.endsWith('/rpc/jimport_is_admin'))return reply(true);
 if(u.pathname.endsWith('/jimport_ml_sessions'))return reply([{uid,session_id:'sid',encrypted_token:seal(token),revision:'revision',refreshing:false}]);
 if(u.pathname.endsWith('/products'))return reply([product]);
 if(u.pathname.endsWith('/jimport_inventory_private'))return reply([{quantity:2}]);
 if(u.pathname.endsWith('/jimport_erp_links'))return reply([]);
 if(u.pathname.endsWith('/jimport_ml_listings')){if(opt.method==='POST'||opt.method==='PATCH'){row={...row,...data};return reply([row]);}return reply(row?[row]:[]);}
 if(u.pathname.endsWith('/domain_discovery/search'))return reply([{category_id:'MEC123'}]);
 if(u.pathname==='/categories/MEC123/attributes')return reply([{id:'BRAND',value_type:'string'},{id:'MODEL',value_type:'string'},{id:'GTIN',value_type:'string'}]);
 if(u.pathname.endsWith('/available_listing_types'))return reply({available:[{id:'free',remaining_listings:2},{id:'gold_special',remaining_listings:null}]});
 if(u.pathname.endsWith('/listing_prices'))return reply({listing_type_id:'free',listing_fee_amount:0,sale_fee_amount:fee});
 if(u.pathname.endsWith('/items/search')){
   if(u.searchParams.get('status')==='active'){
     assert.equal(u.searchParams.get('listing_type_id'),'free');
     return quotaError?reply({},503):reply({seller_id:seller,paging:{total:activeCount},results:activeCount?['MEC456']:[]});
   }
   return reply({results:found?['MEC456']:[]});
 }
 if(u.pathname==='/items/MEC456'){if(opt.method==='PUT')assert.equal(data.available_quantity,1);return reply({id:'MEC456',seller_id:seller,listing_type_id:'free'});}
 if(u.pathname==='/items/validate'){assert.ok(data.family_name);assert.equal('title' in data,false);return reply({});}
 if(u.pathname==='/items'&&opt.method==='POST'){assert.equal(data.listing_type_id,'free');assert.equal(data.available_quantity,1);if(timeout)throw Error('simulated timeout');return reply({id:'MEC456'},201);}
 throw Error('Unexpected '+url);
};
async function call(action,extra={},headers={}){
 const req={method:'POST',headers:{origin:'https://jimport-web.vercel.app',authorization:'Bearer mock',cookie:'jml_session='+seal({uid,sid:'sid'}),...headers},body:{action,productId:id,payload:input,selection:[id],...extra}};
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.data=v;return this}};
 await handler(req,res);return res;
}
(async()=>{
 let r=await call('connect');assert.equal(r.code,200);
 const url=new URL(r.data.url),state=unseal(r.headers['Set-Cookie'][0].split(';')[0].split('=')[1]);
 assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 assert.equal(url.searchParams.get('code_challenge'),crypto.createHash('sha256').update(state.verifier).digest('base64url'));
 assert.equal(url.searchParams.get('state'),state.state);
 r=await call('autoPrepare',{mode:'free'});assert.equal(r.data.valid,true);assert.equal(r.data.draft.listing_type_id,'free');assert.equal(r.data.draft.available_quantity,1);assert.ok(r.data.detail.startsWith('VALIDADO:'));assert.equal(r.data.draft.attributes.some(a=>a.id==='GTIN'),false);assert.ok(row.draft);row={...row,status:'failed',detail:'REVISAR: missing [family_name]',draft:{...row.draft,title:'old schema'}};const previousPredictions=calls.filter(x=>x[0].endsWith('/domain_discovery/search')).length;r=await call('autoPrepare',{mode:'free'});assert.equal(r.data.valid,true);assert.equal(calls.filter(x=>x[0].endsWith('/domain_discovery/search')).length,previousPredictions);r=await call('validate');assert.equal(r.data.valid,true);
 r=await call('publish',{confirm:true});assert.equal(r.code,403);
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,0);
 r=await call('status',{}, {origin:'https://untrusted.example'});assert.equal(r.code,403);
 process.env.JIMPORT_ML_LIVE='true';
 r=await call('quota');assert.deepEqual(r.data,{active:0,limit:15,remaining:15});
 activeCount=14;r=await call('quota');assert.equal(r.data.remaining,1);
 activeCount=15;r=await call('publish',{confirm:true});assert.equal(r.data.status,'failed');assert.match(r.data.detail,/Límite de 15/);
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,0);
 activeCount=0;quotaError=true;r=await call('publish',{confirm:true});assert.equal(r.code,503);quotaError=false;
 r=await call('publish',{confirm:true,selection:[]});assert.equal(r.code,400);
 r=await call('publish',{confirm:true,selection:[id,id]});assert.equal(r.code,400);
 r=await call('publish',{confirm:true,selection:[id,...Array.from({length:15},(_,i)=>'00000000-0000-4000-8000-'+String(i+100).padStart(12,'0'))]});assert.equal(r.code,400);
 r=await call('publish',{confirm:true,payload:{...input,listing_type_id:'gold_special'}});assert.equal(r.data.status,'failed');assert.match(r.data.detail,/Solo está autorizada/);
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,0);
 found=true;
 r=await call('publish',{confirm:true});assert.equal(r.data.item_id,'MEC456');r=await call('sync',{confirm:true});assert.equal(r.data.status,'published');
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,0);
 row=null;found=false;fee=2; r=await call('publish',{confirm:true});assert.equal(r.data.status,'failed');assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,0);fee=0;row=null;timeout=true;
 r=await call('publish',{confirm:true});assert.equal(r.data.status,'uncertain');
 r=await call('publish',{confirm:true});assert.equal(r.code,409);
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,1);
 const rejection='Respuesta de creación no confirmada (HTTP 400): Listing type is temporarily unavailable. Please try again; · Comprueba el SKU.';
 const former={...row,status:'uncertain',detail:rejection,updated_at:new Date(Date.now()-20*60000).toISOString(),item_id:null,draft:prepare(product,input)};
 assert.equal(definitivelyRejected(former),true);
 assert.equal(definitivelyRejected({...former,detail:'Resultado incierto; revisar SKU.'}),false);
 assert.equal(definitivelyRejected({...former,updated_at:new Date().toISOString()}),false);
 row=former;timeout=false;found=false;
 r=await call('repairPrepare');assert.equal(r.data.valid,true);assert.equal(row.status,'pending');assert.equal(row.draft.available_quantity,1);
 row=former;found=true;r=await call('repairPrepare');assert.equal(r.data.status,'published');assert.equal(r.data.item_id,'MEC456');
 row={...former,detail:'Resultado incierto; revisar SKU.'};found=false;r=await call('repairPrepare');assert.equal(r.data.status,'uncertain');assert.equal(row.status,'uncertain');
 assert.equal(calls.filter(x=>x[0]==='/items'&&x[1]==='POST').length,1);
 const kit={...product,brand:'DJI',model:'MIC MINI',image_url:'https://example.com/Dji-mic-mini-2TX-1RX.jpg',description:'Incluye estuche de carga'};
 const spec=[{id:'PIECES_NUMBER',value_type:'number'},{id:'IS_FACTORY_KIT',value_type:'boolean',values:[{id:'1',name:'Sí'},{id:'0',name:'No'}]}];
 assert.deepEqual(knownAttributes(kit,spec),[{id:'PIECES_NUMBER',value_name:'4'},{id:'IS_FACTORY_KIT',value_id:'1'}]);
 assert.deepEqual(knownAttributes({...kit,description:'Sólo transmisor'},spec),[]);

 console.log('PASS: auto category, brand/model, free modality, persistent validation, PKCE, manual selection limit, account quota, no paid listings, stock max 1, sync cap, dry run, duplicate SKU, uncertainty (all HTTP mocked)');
})().catch(e=>{console.error(e);process.exitCode=1});
