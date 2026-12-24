/* JIMPORT: única regla de precio LIVE, compartida por la tienda y el administrador. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.JIMPORT_LIVE_PRICE=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function cents(value){
    if(value==null||typeof value==='boolean'||String(value).trim()==='')return null;
    const price=Number(value);
    if(!Number.isFinite(price)||price<0)return null;
    const result=Math.round(price*100);
    return Number.isSafeInteger(result)?result:null;
  }
  function details(p){
    const r=cents(p?.price),w=cents(p?.wholesale_price);
    if(r===null||r===0)return {value:(w??r??0)/100,status:'missing_retail'};
    if(w===null||w===0)return {value:r/100,status:'missing_wholesale'};
    const low=Math.min(r,w),high=Math.max(r,w);
    // Regla histórica: promedio redondeado hacia abajo al dólar entero.
    // Nunca dejar el precio fuera del intervalo si los precios tienen centavos.
    const whole=Math.floor((r+w)/200)*100;
    const live=whole<low||whole>high?Math.round((r+w)/2):whole;
    return {value:live/100,status:w>r?'reversed':r===w?'equal':'ok'};
  }
  return {details,price:p=>details(p).value};
});
