const fs=require('fs'),vm=require('vm'),assert=require('assert');
for(const file of ['index.html','portal.html']){
 const code=fs.readFileSync(__dirname+'/'+file,'utf8');const start=code.indexOf('function normalizedSearch('),end=code.indexOf('function thumbMarkup()',start);
 const ctx={Option:class{constructor(text,value){this.text=text;this.value=value;}}};vm.createContext(ctx);vm.runInContext(code.slice(start,end),ctx);
 const customers=[{id:'1',name:'José Pérez',doc:'DEMO-0123456789',email:'j@example.invalid',phone:'00011'},{id:'2',name:'José Díaz',doc:'DEMO-0987654321',phone:'00022'}];
 const input={value:'',handlers:{},addEventListener(k,f){this.handlers[k]=f}},select={value:'1',options:[],replaceChildren(){this.options=[];this.value=''},add(o){this.options.push(o)},focus(){}};
 let reset=ctx.bindCustomerSearch(input,select,customers,()=>{});
 input.value='jose';input.handlers.input();assert.equal(select.value,'');assert.equal(select.options.filter(o=>['1','2'].includes(o.value)).length,2);
 input.value='0123456789';input.handlers.input();assert.equal(select.value,'1');
 input.value='00022';input.handlers.input();assert.equal(select.value,'2');
 input.value='sin coincidencia';input.handlers.input();assert.equal(select.value,'');
 reset();assert.equal(select.options.filter(o=>['1','2'].includes(o.value)).length,2);assert(select.options.some(o=>o.value==='__new__'));
 assert(ctx.productMatches({name:'Cargador rápido',sku:'UG30',barcode:'789'},'rapido'));assert(ctx.productMatches({name:'Cable',sku:'UG30',barcode:'789'},'789'));
}
console.log('PASS: name accents, ID, phone, multiple/no matches, new customer, product search');
