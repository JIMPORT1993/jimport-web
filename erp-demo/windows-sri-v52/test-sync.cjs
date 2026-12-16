const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('crypto');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const script=html.split('<script>')[1].split('</script>')[0];
const clone=x=>JSON.parse(JSON.stringify(x));
let remote=null, writes=0, offline=false;
function fixture(){
 const elements=new Map(),local=new Map();
 const elem=()=>({open:false,style:{},dataset:{},addEventListener(){},set innerHTML(v){},set textContent(v){},get textContent(){return ''},querySelector(){return elem()},querySelectorAll(){return []}});
 const ctx=vm.createContext({console,crypto:webcrypto,TextEncoder,Uint8Array,Intl,Date,AbortSignal,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},document:{querySelector:s=>{if(!elements.has(s))elements.set(s,elem());return elements.get(s)},querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},confirm:()=>true});
 vm.runInContext(script,ctx);
 ctx.mock=async(path,opts={})=>{
  if(offline)throw Error('offline');
  if(!path.startsWith('/rest/v1/jimport_erp_demo_v1'))throw Error('Unexpected API '+path);
  if(!opts.method)return remote?[clone(remote)]:[];
  const payload=JSON.parse(opts.body);
  if(opts.method==='POST'){
   if(remote){const e=Error('Duplicate');e.status=409;throw e}
   remote=clone(payload);writes++;return [clone(remote)]
  }
  if(opts.method==='PATCH'){
   const expected=Number(path.match(/revision=eq\.(\d+)/)[1]);
   if(!remote||remote.revision!==expected)return [];
   remote={...remote,...clone(payload)};writes++;return [clone(remote)]
  }
  throw Error('unsupported method')
 };
 vm.runInContext("api=mock;session={user:{id:'test-admin'},access_token:'fake'};syncEnabled=true;render=()=>{};paintSync=()=>{}",ctx);
 return {ctx,run:code=>vm.runInContext(code,ctx),tick:()=>vm.runInContext("syncTick()",ctx)}
}
(async()=>{
 const a=fixture(),b=fixture();
 await a.tick();assert.equal(remote.revision,1);
 await b.tick();assert.equal(b.run("meta.rev"),1);
 a.run("db.products.push({id:'p-new',sku:'DEMO-SYNC',barcode:'0001234567890',name:'Producto de sincronización',stock:7,min:2,cost:500,price:1000})");
 await a.tick();assert.equal(remote.revision,2);
 await b.tick();assert.equal(b.run("findCode('0001234567890').stock"),7);
 b.run("addTransaction('sale','c1',[{product:'p-new',qty:2,price:1000}],0,'Efectivo')");
 await b.tick();assert.equal(remote.revision,3);
 await a.tick();assert.equal(a.run("findCode('DEMO-SYNC').stock"),5);assert.equal(a.run("cashTotal()"),2000);
 a.run("findCode('DEMO-SYNC').stock=4");b.run("findCode('DEMO-SYNC').stock=3");
 await a.tick();await b.tick();assert.equal(remote.revision,4);assert.equal(remote.snapshot.products.find(p=>p.id==='p-new').stock,4);assert.equal(b.run("findCode('DEMO-SYNC').stock"),3);assert.equal(b.run("syncEnabled"),false);
 offline=true;a.run("findCode('DEMO-SYNC').stock=2");await a.tick();assert.equal(a.run("findCode('DEMO-SYNC').stock"),2);assert.equal(remote.revision,4);
 offline=false;await a.tick();assert.equal(remote.revision,5);assert.equal(remote.snapshot.products.find(p=>p.id==='p-new').stock,2);
 const c=fixture();await c.tick();assert.equal(c.run("findCode('DEMO-SYNC').stock"),2);
 const d=fixture();d.run("db.products[0].name='Cambio local sin base'");await d.tick();assert.equal(d.run("syncEnabled"),false);assert.equal(remote.revision,5);assert.equal(d.run("db.products[0].name"),'Cambio local sin base');
 const previous=writes;await c.tick();assert.equal(writes,previous);
 assert.equal(a.run("syncDecision({localHash:'dirty',remoteHash:'remote',remoteRev:9,baseline:{owner:'test-admin',rev:8,hash:'base'},pristineHash:'seed',owner:'test-admin'})"),'conflict');
 assert.throws(()=>a.run("validateProductCode({id:'other',sku:'OTHER',barcode:'0001234567890'})"),/asignado/);
 assert.throws(()=>a.run("addTransaction('sale','c1',[{product:'p-new',qty:3,price:1000}],0,'Efectivo')"),/Stock insuficiente/);
 const e=fixture();
 e.run("addTransaction('sale','c1',[{product:'p1',qty:1,price:1000}],0,'Crédito')");
 assert.equal(e.run("creditOutstanding('sales',db.sales[0].id)"),1000);
 e.run("settleCredit('sales',db.sales[0].id,300,'Efectivo')");
 assert.equal(e.run("creditOutstanding('sales',db.sales[0].id)"),700);
 assert.equal(e.run("cashTotal()"),300);
 assert.throws(()=>e.run("settleCredit('sales',db.sales[0].id,701,'Efectivo')"),/supera/);
 e.run("settleCredit('sales',db.sales[0].id,700,'Transferencia')");
 assert.equal(e.run("creditOutstanding('sales',db.sales[0].id)"),0);
 e.run("addTransaction('purchase','s1',[{product:'p2',qty:1,price:500}],0,'Crédito')");
 e.run("settleCredit('purchases',db.purchases[0].id,200,'Transferencia')");
 assert.equal(e.run("creditOutstanding('purchases',db.purchases[0].id)"),300);
 assert.equal(e.run("accountingPeriod().debit===accountingPeriod().credit"),true);
 e.run("reportFrom='2099-01-01'");
 assert.equal(e.run("accountingPeriod().income"),0);
 console.log('PASS: credit collection, partial supplier payment, overpayment prevention, balanced journals and date filter.');
 console.log('PASS: two-client initial sync, bidirectional product/stock, accounting, revision conflict preservation, offline retry, first login conflict, unchanged snapshots, barcode uniqueness, oversell rejection.');
})().catch(e=>{console.error(e);process.exitCode=1});
