const assert=require('node:assert/strict');
const exp=require('../admin-erp-export.js'),live=require('../lib/live-price.js');
const products=[
{id:'968a9d78-1154-4b56-a79d-efab1247b89f',name:'A normal',price:62,wholesale_price:58,image_url:'/assets/test.webp',active:true},
{id:'11111111-1111-4111-8111-111111111111',name:'B sin mayorista',price:30,wholesale_price:null,active:true},
{id:'22222222-2222-4222-8222-222222222222',name:'C igual',price:20,wholesale_price:20,active:true},
{id:'33333333-3333-4333-8333-333333333333',name:'D invertido',price:20,wholesale_price:30},
{id:'44444444-4444-4444-8444-444444444444',name:'E válido',price:10.99,wholesale_price:10.75,gallery_images:['/assets/foto.webp']}
];
const links=[{product_id:products[4].id,sku:'00001'}];
assert.equal(live.review(products[1]),'missing_wholesale');
assert.equal(live.review(products[2]),'equal');
assert.equal(live.review(products[3]),'reversed');
assert.equal(live.review({price:0,wholesale_price:0}),'missing_wholesale');
const result=exp.preparePriceExport(products,links,'live');
assert.deepEqual(result.rows,[['C2N6L4',60],['00001',10.87]]);
assert.equal(result.omitted.length,3);
assert.equal(result.details[0][7],'https://jimport-web.vercel.app/assets/test.webp');
assert.equal(result.details[1][7],'https://jimport-web.vercel.app/assets/foto.webp');
assert.equal(exp.preparePriceExport(products,links,'retail').rows.length,5);
assert.deepEqual(exp.preparePriceExport(products,links,'wholesale').rows,[['C2N6L4',58],['00001',10.75]]);
const full=exp.prepare(products,[],links);
assert.equal(full.invRows[1][6],62);
assert.equal(full.invRows[1][full.invRows[0].indexOf('live_price')],60);
const mock={utils:{book_new:()=>({sheets:{}}),aoa_to_sheet:rows=>({rows,'!ref':'A1:B'+rows.length}),encode_cell:()=> 'unused',book_append_sheet:(book,sheet,name)=>{book.sheets[name]=sheet}}};
const wb=exp.priceWorkbook(mock,result);
assert.deepEqual(wb.sheets.Inventario.rows,[['sku','price'],...result.rows]);
assert.equal(wb.sheets['Pendientes de revisar'].rows.length,4);
console.log('ERP: modalidades, revisión de mayoristas, SKU, fotos y formato Solo precios OK.');
