'use strict';
// Simulated DOM + network integration: invokes the real panel handlers,
// without contacting the web, database or Mercado Libre.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const nodes=new Map();
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.value='';this.checked=false;this.disabled=false;this.textContent='';this.id='';}
 set innerHTML(html){
   for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
     const n=new Element(match[1]);n.id=match[3];n.disabled=/\bdisabled\b/.test(match[2]);const v=match[2].match(/\bvalue="([^"]*)"/);if(v)n.value=v[1];if(n.id==='mlView')n.value='all';nodes.set(n.id,n);
   }
 }
 append(...children){this.children.push(...children);}
 prepend(child){this.children.unshift(child);if(child.id)nodes.set(child.id,child);}
 replaceChildren(...children){this.children=children;}
 setAttribute(k,v){this[k]=v;}
}
const root=new Element('main');root.id='dashboard';nodes.set(root.id,root);
const doc={getElementById:id=>nodes.get(id),createElement:tag=>new Element(tag),querySelector:()=>null};
const rows=Array.from({length:20},(_,i)=>({id:'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),name:'Producto '+String(i+1).padStart(2,'0'),brand:'UGREEN',model:'M'+(i+1),category:'Cargadores',price:10+i,active:true,image_url:'https://example.invalid/photo.jpg',gallery_images:[]}));
const inventory=rows.map(p=>({product_id:p.id,quantity:8}));
const mock={active:0,requests:[],history:[],rows};
const client={auth:{getSession:async()=>({data:{session:{access_token:'mock'}}})},rpc:async()=>({data:true}),from:table=>({select:()=>({order:()=>({range:async(from,to)=>({data:(table==='products'?rows:inventory).slice(from,to+1)})})})})};
const fetch=async(url,opts)=>{
  const req=JSON.parse(opts.body);mock.requests.push(req);
  const draft=p=>({category_id:'MEC123',listing_type_id:'free',available_quantity:1,price:p.price,attributes:[]});
  const p=rows.find(p=>p.id===req.productId);
  let result={};
  switch(req.action){
    case 'status':result={configured:true,connected:true,seller:'Simulado',livePublishing:true};break;
    case 'quota':result={active:mock.active,limit:15,remaining:15-mock.active};break;
    case 'history':result={rows:mock.history};break;
    case 'repairPrepare':result={product_id:p.id,status:'pending',valid:true,detail:'VALIDADO: gratis',draft:draft(p)};mock.history.push(result);break;
    case 'publish':result={status:'published',item_id:'MEC123456',detail:'Publicada'};mock.active++;mock.history=mock.history.map(h=>h.product_id===p.id?{...h,...result}:h);break;
    default:throw Error('Unexpected '+req.action);
  }
  return {ok:true,json:async()=>result};
};
const get=id=>nodes.get(id);
const displayed=()=>get('mlList').children;
function check(i){
 const box=displayed()[i].children[0];assert.equal(box.disabled,false);box.checked=true;box.onchange();
}
let confirmCount=0;
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../admin-mercadolibre.js'),'utf8'),{document:doc,window:{JIMPORT_ADMIN_CLIENT:client,addEventListener:()=>{}},fetch,location:{origin:'https://jimport-web.vercel.app',search:''},URL,URLSearchParams,confirm:()=>{confirmCount++;return true;},setTimeout:fn=>{fn();}});
(async()=>{
 await get('mlLoad').onclick();
 assert.equal(displayed().length,20);
 assert.match(get('mlQuota').textContent,/15 cupos/);
 for(let i=0;i<15;i++)check(i);
 assert.equal(displayed()[15].children[0].disabled,true);
 assert.match(get('mlCount').textContent,/15 \/ 15/);
 get('mlSearch').value='Producto 20';get('mlSearch').oninput();
 assert.equal(displayed().length,1);
 assert.equal(displayed()[0].children[0].disabled,true);
 get('mlSearch').value='';get('mlSearch').oninput();
 get('mlView').value='selected';get('mlView').onchange();
 assert.equal(displayed().length,15);
 get('mlClear').onclick();
 get('mlView').value='all';get('mlView').onchange();
 check(1);check(4);
 assert.equal(get('mlPublish').disabled,true);
 await get('mlPrepareSelected').onclick();
 assert.equal(get('mlPublish').disabled,false);
 assert.deepEqual(mock.requests.filter(r=>r.action==='repairPrepare').map(r=>r.productId),[rows[1].id,rows[4].id]);
 mock.active=14;await get('mlRefreshQuota').onclick();
 assert.match(get('mlQuota').textContent,/1 cupos/);
 assert.equal(get('mlPublish').disabled,true);
 mock.active=0;await get('mlRefreshQuota').onclick();
 assert.equal(get('mlPublish').disabled,false);
 await get('mlPublish').onclick();
 assert.equal(confirmCount,1);
 const published=mock.requests.filter(r=>r.action==='publish');
 assert.deepEqual(published.map(r=>r.productId),[rows[1].id,rows[4].id]);
 for(const r of published){assert.equal(r.payload.available_quantity,1);assert.equal(r.payload.listing_type_id,'free');assert.equal(r.selection.length,2);}
 assert.match(get('mlCount').textContent,/0 \/ 15/);
 assert.match(get('mlStatus').textContent,/Lote terminado/);
 console.log('PASS: simulated DOM selector max 15, search/filter persistence, chosen-only preparation, account quota block, confirmation and chosen-only free publishing with one unit.');
})().catch(e=>{console.error(e);process.exitCode=1;});
