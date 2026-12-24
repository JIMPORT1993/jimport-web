const assert=require('node:assert/strict');
const {price,details}=require('../lib/live-price.js');
const cases=[
  [{price:62,wholesale_price:58},60],
  [{price:30,wholesale_price:27},28],
  [{price:'19.90',wholesale_price:'16.70'},18],
  [{price:10.99,wholesale_price:10.75},10.87],
  [{price:12.50,wholesale_price:12.50},12.50],
  [{price:29.90,wholesale_price:null},29.90],
  [{price:20,wholesale_price:0},20],
  [{price:0,wholesale_price:10},10],
  [{price:0,wholesale_price:0},0],
  [{price:20,wholesale_price:30},25]
];
for(const [p,expected] of cases)assert.equal(price(p),expected,JSON.stringify(p));
assert.equal(details({price:20,wholesale_price:30}).status,'reversed');
assert.equal(details({price:20}).status,'missing_wholesale');
for(let r=1;r<200;r++)for(let w=1;w<200;w++){
  const result=price({price:r/100,wholesale_price:w/100});
  assert(result>=Math.min(r,w)/100&&result<=Math.max(r,w)/100);
}
console.log('LIVE: examples, fallback, warning status and 39,601 cent-range cases OK');
