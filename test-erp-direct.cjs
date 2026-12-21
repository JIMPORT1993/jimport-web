const assert=require('node:assert/strict');
const s=require('./admin-erp-sync');
const fmt=(r,c)=>r+':'+c;
const XLSX={utils:{
 book_new:()=>({SheetNames:[],Sheets:{}}),
 book_append_sheet:(b,s,n)=>(b.SheetNames.push(n),b.Sheets[n]=s),
 aoa_to_sheet:a=>({data:a,'!ref':'mock',...Object.fromEntries(a.flatMap((row,r)=>row.map((v,c)=>[fmt(r,c),{v}])))}),
 decode_range:()=>({e:{r:10,c:15}}),
 encode_cell:({r,c})=>fmt(r,c),
 sheet_to_json:s=>s.data.map(row=>row.slice())
}};
const id='11111111-1111-4111-8111-111111111111';
const id2='22222222-2222-4222-8222-222222222222';
const rows=s.remoteRows([
 {sku:'OLD',barcode:'000123',barcode2:'000124',stock:4,min:1,price:20,cost:8,web_id:id,name:'Existente',brand:'Marca'},
 {sku:'NEW',barcode:'000125',barcode3:'000126',stock:2,min:1,price:12.5,cost:5,name:'Nuevo',brand:'SIN MARCA'},
],XLSX);
assert.equal(rows[0].barcode,'000123');assert.equal(rows[1].price,12.5);
const snapshot={products:[{id,name:'Existente',brand:'Marca',price:19,model:'A',description:'Mi ficha',image_url:'https://example.invalid/photo.png'}],inventory:[{product_id:id,quantity:8,min_quantity:1,landed_cost:7}],links:[{product_id:id,sku:'OLD',barcode:'000123'}]};
const skuFor=(p,l)=>l.sku;
const plan=s.plan(rows,snapshot,skuFor,{stock:true,price:false,cost:false});
assert.equal(plan.actions.length,2);assert.equal(plan.actions[0].payload.quantity,4);
assert.equal(plan.actions[0].payload.update_price,false);assert.equal(plan.actions[0].payload.update_cost,false);assert.ok(!('description'in plan.actions[0].payload));
assert.equal(plan.actions[1].kind,'new');assert.equal(plan.actions[1].payload.barcode,'000125');
assert.ok(plan.actions[1].changes.includes('Nuevo oculto'));
const conflict=s.plan(s.remoteRows([{sku:'OTHER',barcode:'000123',name:'Diferente',stock:1,price:2,brand:'Marca'}],XLSX),snapshot,skuFor);
assert.equal(conflict.actions.length,0);
const duplicate=s.remoteRows([{sku:'X',barcode:'00012',name:'X'},{sku:'Y',barcode:'00012',name:'Y'}],XLSX);
assert.ok(duplicate.every(x=>x.error));
(async()=>{
 let call=0;const client={rpc:async (name,args)=>{call++;if(name==='jimport_erp_request_catalog')return {data:id};assert.equal(args.p_request_id,id);return {data:call===2?{status:'waiting'}:{status:'ready',rows:[{sku:'X'}]}}}};
 assert.equal((await s.requestCatalog(client,()=>{},{wait:async()=>{},maxPolls:3})).rows[0].sku,'X');
 const off={rpc:async(name)=>({data:name==='jimport_erp_request_catalog'?id:{status:'waiting'}})};
 await assert.rejects(s.requestCatalog(off,()=>{},{wait:async()=>{},maxPolls:1}),/no respondió/);
 const replaced={rpc:async(name)=>({data:name==='jimport_erp_request_catalog'?id:{status:'replaced'}})};
 await assert.rejects(s.requestCatalog(replaced,()=>{},{wait:async()=>{},maxPolls:2}),/sustituyó/);
 const abort=new AbortController();abort.abort();assert.equal(await s.requestCatalog(off,()=>{},{signal:abort.signal}),null);
 console.log('PASS web: remote response, confirmed source, zero preservation, stocks and hidden new product, price/cost protection, duplicates, timeout, request replacement, cancellation');
})().catch(e=>{console.error(e);process.exitCode=1});
