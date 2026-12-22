'use strict';
const ai=require('./social-ai-caption.cjs');
const NETWORKS=['Facebook','Instagram'];
const LIMIT=600;
function normalize(tasks){
 if(!Array.isArray(tasks)||!tasks.length||tasks.length>LIMIT)throw Object.assign(Error('Catálogo vacío o demasiado grande para esta comprobación.'),{status:400});
 const map=new Map();
 for(const t of tasks){
  if(!t||!ai.UUID.test(t.productId||'')||!Number.isInteger(t.part)||t.part<0||t.part>100)throw Object.assign(Error('Ficha o parte inválida.'),{status:400});
  const id=t.productId.toLowerCase(),job=ai.job(id,t.part);
  map.set(job,{job,productId:id,part:t.part});
 }
 return [...map.values()];
}
async function readLive(ctx,platform){
 const id=platform==='Facebook'?ctx.creds.FB_PAGE_ID:ctx.creds.IG_USER_ID;
 const token=platform==='Facebook'?ctx.creds.FB_PAGE_TOKEN:ctx.creds.IG_ACCESS_TOKEN;
 if(!id||!token||!/^\d+$/.test(String(id)))return {complete:false,ids:new Set(),message:'Cuenta no conectada.'};
 const ids=new Set(),deadline=Date.now()+32000;
 let after='',cursorSeen=new Set();
 async function get(path,params){
  const ms=Math.min(7500,deadline-Date.now());if(ms<=0)throw Error('Tiempo de consulta agotado.');
  const r=await fetch(ctx.graph()+encodeURIComponent(id)+path+'?'+new URLSearchParams(params),{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(ms)});
  const d=await r.json().catch(()=>null);if(!r.ok||!d)throw Error('Meta no autorizó la lectura completa de la cuenta (HTTP '+r.status+').');return d;
 }
 try{
  const account=await get('',{fields:'id'});if(String(account.id)!==String(id))throw Error('La identidad de la cuenta no coincide.');
  for(let page=0;page<20;page++){
   const params={fields:'id',limit:'100'};if(after)params.after=after;
   const edge=platform==='Facebook'?'/published_posts':'/media';
   const result=await get(edge,params);
   if(!Array.isArray(result.data))throw Error('Meta no devolvió una lista verificable.');
   for(const x of result.data){if(!x?.id)throw Error('Meta devolvió una publicación sin ID.');ids.add(String(x.id));}
   if(!result.paging?.next)return {complete:true,ids};
   after=result.paging?.cursors?.after;
   if(!after||cursorSeen.has(after))throw Error('No se pudo completar la paginación.');
   cursorSeen.add(after);
  }
  return {complete:false,ids,message:'La cuenta supera el límite de lectura de una consulta. Se conservan los registros no verificados.'};
 }catch(e){return {complete:false,ids,message:String(e.message||'No se pudo leer Meta.').slice(0,180)};}
}
async function tracks(ctx,tasks,release){
 const list=normalize(tasks),records=[];
 // Chunk the lookup so the URL is safely below request length limits.
 const groups=[];for(let i=0;i<list.length;i+=35)groups.push(list.slice(i,i+35));
 for(let i=0;i<groups.length;i+=5){
  const results=await Promise.all(groups.slice(i,i+5).map(g=>ctx.request(ctx.base+'/rest/v1/jimport_marketing_posts?job=in.('+g.map(t=>t.job).join(',')+')&platform=in.(Facebook,Instagram)&select=job,platform,status,external_id,created_at',{headers:ctx.db()})));
  for(const r of results)records.push(...r);
 }
 const logs=new Map(records.map(x=>[x.job+'|'+x.platform,x]));
 const remote={};await Promise.all(NETWORKS.map(async n=>{
  remote[n]=records.some(x=>x.platform===n&&x.status==='published'&&x.external_id)?await readLive(ctx,n):{complete:true,ids:new Set(),message:'No hay envíos confirmados que contrastar.'};
 }));
 const entries=[],messages={},released={Facebook:0,Instagram:0},candidates=[];
 for(const n of NETWORKS)if(remote[n].message)messages[n]=remote[n].message;
 for(const t of list)for(const n of NETWORKS){
  const row=logs.get(t.job+'|'+n),live=remote[n];
  let state='pending',externalId=row?.external_id||null;
  if(row){
   if(row.status==='published'&&externalId){
    if(live.ids.has(String(externalId)))state='published';
    else if(live.complete){
     // Do not rely on absence immediately after an API publication (read-after-write delays).
     const age=Date.now()-new Date(row.created_at).getTime();
     state=Number.isFinite(age)&&age>=300000?'missing':'review';
     if(state==='missing'&&release)candidates.push({job:t.job,platform:n,externalId:String(externalId),createdAt:row.created_at});
    }else state='unverified';
   }else state='review';
  }
  entries.push({...t,platform:n,state,externalId});
 }
 // Use bounded concurrency; each release archives and removes the active claim atomically.
 const entryMap=new Map(entries.map(e=>[e.job+'|'+e.platform,e]));
 for(let i=0;i<candidates.length;i+=16)await Promise.all(candidates.slice(i,i+16).map(async c=>{
  const entry=entryMap.get(c.job+'|'+c.platform);
  try{const result=await ctx.post(ctx.base+'/rest/v1/rpc/jimport_social_ai_release_missing',{p_job:c.job,p_platform:c.platform,p_external_id:c.externalId,p_created_at:c.createdAt},ctx.db());if(result===true){entry.state='pending';entry.externalId=null;released[c.platform]++;}else entry.state='review';}
  catch{entry.state='review';}
 }));
 return {entries,messages,released};
}
module.exports={tracks,normalize,readLive};
