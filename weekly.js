/* Campaña semanal: precios independientes por modalidad. */
window.JIMPORT_WEEKLY=(()=>{
 const empty=()=>({enabled:false,display_mode:'retail',percent:25,start:null,end:null,items:{},title:'Ofertas de la semana'});
 let config=empty();
 const load=async db=>{const {data,error}=await db.from('jimport_store_settings').select('weekly_offer').eq('id','main').maybeSingle();if(error){if(error.code==='42703'||error.code==='PGRST204'){config=empty();return config;}throw error;}config={...empty(),...(data?.weekly_offer||{})};return config;};
 const active=()=>config.enabled===true&&Date.parse(config.start)<=Date.now()&&Date.now()<Date.parse(config.end);
 const calculate=(base,item,percent,mode='retail')=>{const i=item&&typeof item==='object'?item:{};const sale=Math.ceil(Number(i.prices?.[mode]??base)-1e-9), rate=Number(i.percent??percent);if(!(sale>0&&Number.isFinite(sale)&&rate>=0&&rate<=99))return null;const target=Math.ceil(sale*(1+rate/100)-1e-9);const verified=Number(i.references?.[mode]);const regular=Number.isInteger(verified)&&verified>sale?verified:null;return {sale,target,regular,percent:regular?Math.floor((regular-sale)/regular*100):0};};
 const offer=(p,base,bf=false,mode='retail')=>{if(bf||!active()||!p||!Object.prototype.hasOwnProperty.call(config.items||{},String(p.id)))return null;const selected=['retail','live','wholesale'].includes(config.display_mode)?config.display_mode:mode;const retail=Number(p.price||0),wholesale=Number(p.wholesale_price??p.price??0),selectedBase=selected==='wholesale'?wholesale:selected==='live'?(retail>0&&wholesale>0?Math.floor((retail+wholesale)/2):(retail||wholesale)):retail;return calculate(selectedBase,config.items[String(p.id)],config.percent,selected);};
 return {load,active,offer,calculate,get:()=>config,signature:()=>JSON.stringify([config,active()])};
})();
