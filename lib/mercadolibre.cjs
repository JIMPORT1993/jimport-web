'use strict';
const crypto = require('node:crypto');
const ORIGIN = 'https://jimport-web.vercel.app';
const REDIRECT = ORIGIN + '/api/mercadolibre/callback';
const CLIENT = '5123576616998167';
const DB = 'https://jzthabpvevvustttlreb.supabase.co';
const KEY = 'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const API = 'https://api.mercadolibre.com';
const secret = () => process.env.JIMPORT_ML_CLIENT_SECRET;
const rand = () => crypto.randomBytes(32).toString('base64url');
const key = () => crypto.createHash('sha256').update('jimport-ml-v2:'+ (process.env.JIMPORT_ML_ENCRYPTION_KEY || secret())).digest();
const live = () => process.env.JIMPORT_ML_LIVE === 'true' && process.env.VERCEL_ENV === 'production';
function seal(value) {
  const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key(),iv);
  const data=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);
  return Buffer.concat([iv,c.getAuthTag(),data]).toString('base64url');
}
function unseal(value) {
  try { if(!secret()||!value)return null; const b=Buffer.from(value,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));
    d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString());
  } catch {return null;}
}
function cookie(req,name){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);}
function setCookies(res, entries){res.setHeader('Set-Cookie',entries.map(([name,value,age])=>name+'='+value+'; Path=/api/mercadolibre; HttpOnly; Secure; SameSite=Lax; Max-Age='+age));}
function reply(res,status,value){return res.status(status).json(value);}
function fail(message,status=400){const e=new Error(message);e.status=status;throw e;}
async function json(url,options={}) {
  const r=await fetch(url,{...options,signal:AbortSignal.timeout(15000)});
  let body;try{body=await r.json();}catch{body={};}
  return {ok:r.ok,status:r.status,body};
}
async function db(path, options={}){
  const k=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!k)fail('Falta configuración privada de Supabase.',503);
  const r=await json(DB+'/rest/v1/'+path,{...options,headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json',Prefer:'return=representation',...options.headers}});
  if(!r.ok)fail('No se pudo acceder al registro seguro de Mercado Libre.',503);
  return r.body;
}
const eq=v=>encodeURIComponent(String(v));
const uidPath=uid=>'jimport_ml_sessions?uid=eq.'+eq(uid);
const listingPath=(seller,id)=>'jimport_ml_listings?seller_id=eq.'+eq(seller)+(id?'&product_id=eq.'+eq(id):'');
async function session(req,uid){
  const ref=unseal(cookie(req,'jml_session'));
  if(ref?.uid!==uid||!ref.sid)return null;
  const [row]=await db(uidPath(uid)+'&session_id=eq.'+eq(ref.sid));
  if(!row)return null;
  const token=unseal(row.encrypted_token);
  return token?{row,token}:null;
}
async function fresh(s){
  if(s.token.expiry>Date.now()+60000)return s.token;
  if(s.row.refreshing)fail('Renovación en curso o interrumpida. Espera o reconecta.',409);
  const path=uidPath(s.row.uid)+'&session_id=eq.'+eq(s.row.session_id)+'&revision=eq.'+eq(s.row.revision);
  const claimed=await db(path+'&refreshing=eq.false',{method:'PATCH',body:JSON.stringify({refreshing:true})});
  if(!claimed.length)fail('Otra ventana está renovando la conexión. Vuelve a intentar.',409);
  const next={...s.token,...await exchange({grant_type:'refresh_token',refresh_token:s.token.refresh})};
  const saved=await db(path,{method:'PATCH',body:JSON.stringify({encrypted_token:seal(next),revision:rand(),refreshing:false})});
  if(!saved.length)fail('La sesión cambió. Reconecta.',409);
  return next;
}
function photoUrls(p){
  return [...new Set([p.image_url,...(Array.isArray(p.gallery_images)?p.gallery_images:[]).map(v=>typeof v==='string'?v:v?.url)].filter(Boolean).map(v=>{try{const u=new URL(v,ORIGIN);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}).filter(Boolean))];
}
function validGTIN(value){
  const code=String(value??'').trim();
  if(!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(code)||/^0+$/.test(code))return null;
  const n=Array.from(code).reduce((sum,d,i)=>sum+Number(d)*((code.length-1-i)%2?3:1),0);
  return n%10===0?code:null;
}
function gtinFromLink(link){
  const main=validGTIN(link?.barcode);
  if(main)return main;
  const other=[...new Set([validGTIN(link?.barcode2),validGTIN(link?.barcode3)].filter(Boolean))];
  return other.length===1?other[0]:null;
}
async function catalog(id){
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id||''))fail('Producto inválido.');
  const [[p],[inv],[link]]=await Promise.all([db('products?id=eq.'+eq(id)+'&select=id,name,brand,model,category,price,active,image_url,gallery_images,description'),db('jimport_inventory_private?product_id=eq.'+eq(id)+'&select=quantity'),db('jimport_erp_links?product_id=eq.'+eq(id)+'&select=barcode,barcode2,barcode3')]);
  if(!p||p.active===false)fail('Producto inactivo o inexistente.');
  return {...p,quantity:inv&&Number.isInteger(inv.quantity)&&inv.quantity>=0?inv.quantity:null,gtin:gtinFromLink(link)};
}
function prepare(p,input){
  const price=Number(input?.price),quantity=Number(input?.available_quantity);
  if(!/^MEC\d+$/.test(input?.category_id||'')||!/^\w{1,40}$/.test(input?.listing_type_id||'')||!Number.isFinite(price)||price<=0||!Number.isInteger(quantity)||quantity<1||quantity>p.quantity||!photoUrls(p).length||!Array.isArray(input?.attributes))fail('Revisa categoría, modalidad, precio, stock y fotos.');
  const sku='JIMPORT-'+p.id;
  const attrs=input.attributes.filter(a=>a&&typeof a.id==='string'&&a.id!=='SELLER_SKU'&&a.id!=='ITEM_CONDITION');
  attrs.push({id:'ITEM_CONDITION',value_id:'2230284'});
  if(p.gtin){for(let i=attrs.length-1;i>=0;i--)if(['GTIN','EMPTY_GTIN_REASON'].includes(attrs[i].id))attrs.splice(i,1);attrs.push({id:'GTIN',value_name:p.gtin});}
  attrs.push({id:'SELLER_SKU',value_name:sku});
  const familyName=Array.from(String(p.name).trim()).slice(0,60).join('').trim();
  if(!familyName)fail('Falta el nombre del producto.');
  return {family_name:familyName,category_id:input.category_id,price,currency_id:'USD',available_quantity:quantity,buying_mode:'buy_it_now',listing_type_id:input.listing_type_id,condition:'new',pictures:photoUrls(p).map(source=>({source})),attributes:attrs};
}
async function searchSku(token,p){
  const sku='JIMPORT-'+p.id;
  const r=await ml('/users/'+eq(token.seller)+'/items/search?seller_sku='+eq(sku),token.access);
  const old=await ml('/users/'+eq(token.seller)+'/items/search?sku='+eq(sku),token.access);
  if(!r.ok||!old.ok||!Array.isArray(r.body.results)||!Array.isArray(old.body.results))fail('No se pudo comprobar duplicados. No se enviará ningún producto.',409);
  const ids=[...new Set([...r.body.results,...old.body.results])];
  if(ids.some(id=>!/^MEC\d+$/.test(id))||ids.length>1)fail('Hay varias publicaciones con este SKU. Revisa Mercado Libre.',409);
  if(!ids.length)return null;
  const item=await ml('/items/'+ids[0],token.access);
  if(!item.ok||String(item.body.seller_id)!==String(token.seller))fail('No se pudo comprobar el propietario de la publicación.',409);
  return ids[0];
}
async function record(seller,id,changes){
  return db(listingPath(seller,id),{method:'PATCH',body:JSON.stringify({...changes,updated_at:new Date().toISOString()})});
}
function norm(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
// Only recognize explicit connector names. Compatibility/device names, wattage and model
// numbers are not evidence for a connector or a barcode.
const CONNECTOR_PATTERN=String.raw`\b(?:usb[\s-]*(?:tipo[\s-]*|type[\s-]*)?[abc]|tipo[\s-]*[abc]|type[\s-]*[abc]|micro[\s-]*usb|mini[\s-]*usb|lightning|display[\s-]*port|hdmi|(?:jack[\s-]*)?3[.,]5\s*(?:mm)?|aux)\b`;
function connectors(text){
  const found=norm(text).match(new RegExp(CONNECTOR_PATTERN,'g'))||[];
  return found.map(x=>{
    const key=x.replace(/[\s-]+/g,'');
    if(/^(?:usb(?:tipo|type)?|tipo|type)[abc]$/.test(key))return 'USB-'+key.slice(-1).toUpperCase();
    if(key==='microusb')return 'Micro USB';
    if(key==='miniusb')return 'Mini USB';
    if(key==='lightning')return 'Lightning';
    if(key==='displayport')return 'DisplayPort';
    if(key==='hdmi')return 'HDMI';
    return '3.5 mm';
  });
}
function connectorPair(text){
  const n=norm(text);
  const match=n.match(new RegExp('('+CONNECTOR_PATTERN+')\\s*(?:a|al|to|→|/|[-–])\\s*('+CONNECTOR_PATTERN+')','i'));
  if(match)return [connectors(match[1])[0],connectors(match[2])[0]];
  const explicit=n.match(new RegExp('(?:entrada|input)\\s*[:=]?\\s*('+CONNECTOR_PATTERN+')[^\\n|.;]{0,45}(?:salida|output)\\s*[:=]?\\s*('+CONNECTOR_PATTERN+')','i'));
  return explicit?[connectors(explicit[1])[0],connectors(explicit[2])[0]]:null;
}
function explicitPorts(p){
  const name=norm(p.name),desc=norm(p.description);
  const result=connectors(name);
  // Only sentences that explicitly name a port, connector or charging cable,
  // not a list of compatible devices.
  for(const line of desc.split(/[\n|.;]/)){
    if(/\b(?:compatible[s]? con|dispositivos compatibles)\b/.test(line)&&!/\b(?:puertos?|conectores?)\s*(?:de\s+|tipo\s+)?(?:usb|tipo|lightning)/.test(line))continue;
    for(const m of line.matchAll(new RegExp('(?:puertos?|conectores?|cables? (?:integrados?|incorporados?)|tipo de conector)\\s*(?:de\\s+|[:=]\\s*)?('+CONNECTOR_PATTERN+')','g')))result.push(...connectors(m[1]));
    for(const m of line.matchAll(new RegExp('('+CONNECTOR_PATTERN+')\\s*(?:de\\s+\\d+\\s*w\\s*)?(?:puertos?|conectores?)','g')))result.push(...connectors(m[1]));
    if(/\b(?:cargador|power bank|bateria externa)\b/.test(line)&&!/\bcompatible[s]?\b/.test(line)) {
      const m=line.match(new RegExp('(?:cargador|power bank|bateria externa)[^.;|]{0,55}?('+CONNECTOR_PATTERN+')'));
      if(m)result.push(...connectors(m[1]));
    }
  }
  return [...new Set(result)];
}
function connectorValue(a,values){
  if(!values.length)return [];
  const same=(x,y)=>x.length===y.length&&x.every(v=>y.includes(v));
  const options=a.values||[],wanted=[...new Set(values)];
  // Match allowed values by their semantic connector names, not substring.
  const exact=options.find(v=>same([...new Set(connectors(v.name))],wanted));
  if(exact?.id)return [{id:a.id,value_id:String(exact.id)}];
  if(wanted.length>1&&a.tags?.multivalued){
    const matched=wanted.map(x=>options.find(v=>same([...new Set(connectors(v.name))],[x])));
    if(matched.every(v=>v?.id))return [{id:a.id,values:matched.map(v=>({id:String(v.id)}))}];
  }
  if(a.value_type==='string')return [{id:a.id,value_name:wanted.join(' + ')}];
  return [];
}
function knownAttributes(p,spec){
  const values={BRAND:p.brand,MODEL:p.model,ITEM_CONDITION:'Nuevo'};
  const title=norm(p.name),desc=norm(p.description);
  const cable=/\b(?:cable|adaptador)\b/.test(title);
  // Verified, exact brand+manufacturer model/SKU only. These are listing
  // attributes, not changes to catalog, price, stock, or ERP.
  const model=norm(p.model),brand=norm(p.brand);
  const verifiedCharger=(brand==='anker'&&model==='a2692')||
    (brand==='ugreen'&&['45947','15550','cd359','25036'].includes(model));
  // https://www.anker.com/products/a2692-45w-usb-c-fast-charger
  // https://www.lulian.cn/product/1665.html
  // https://www.ugreen.jp/products/uno-charger-30w
  const verifiedCable=brand==='ugreen'&&['65092','65383'].includes(model);
  // https://ugreen.mv/products/uno-usb-c-to-usb-c-pd-100w-fast-charging-cable-purple-1m
  // https://ugreenindia.com/products/ugreen-1meter-usb4-gen4-240w-usb-c-to-usb-c-cable-65383
  const pair=cable?(connectorPair(title)||connectorPair(desc)||(verifiedCable?['USB-C','USB-C']:null)):null;
  const ports=verifiedCharger&&(/\bcargador\b/.test(title)||norm(p.category)==='cargadores')?['USB-C']:explicitPorts(p);
  return spec.flatMap(a=>{
    if(a.tags?.read_only||a.tags?.hidden)return [];
    if(a.id==='CONNECTOR_TYPE')return connectorValue(a,ports);
    if(/^(INPUT|OUTPUT)_CONNECTOR(?:S|_TYPE)?$/.test(a.id)&&pair)return connectorValue(a,[pair[a.id.startsWith('INPUT')?0:1]]);
    if(a.id==='CABLE_AND_ADAPTER_TYPE'&&cable){
      const kind=/\badaptador\b/.test(title)?'Adaptador':'Cable';
      const explicit=desc.match(/(?:tipo de cable|tipo de adaptador)\s*[:\t]\s*([^\n|.;]+)/);
      const exact=(a.values||[]).find(v=>norm(v.name)===norm(kind)||(explicit&&norm(v.name)===norm(explicit[1])));
      if(exact?.id)return [{id:a.id,value_id:String(exact.id)}];
      if(a.value_type==='string')return [{id:a.id,value_name:kind}];
      return [];
    }
    const value=String(values[a.id]??'').trim();
    if(!value)return [];
    const exact=(a.values||[]).find(v=>norm(v.name)===norm(value));
    if(exact?.id)return [{id:a.id,value_id:String(exact.id)}];
    // Never infer model/brand, model-specific part number, or manufacture GTIN/specifications.
    if(a.value_type==='string')return [{id:a.id,value_name:value}];
    return [];
  });
}
function explainValidation(result){
  const b=result.body||{};
  const errors=Array.isArray(b.cause)?b.cause.filter(x=>x?.type!=='warning').map(x=>[x.code,x.message].filter(Boolean).join(': ')||'Requisito desconocido'):[];
  return (errors.length?errors.join(' · '):String(b.message||b.error||'HTTP '+result.status)).slice(0,1400);
}
async function savePreparation(seller,id,row,draft,detail,valid){
  const fields={status:valid?'pending':'failed',draft,detail,updated_at:new Date().toISOString()};
  if(row){
    const updated=await db(listingPath(seller,id)+'&status=in.(pending,failed)',{method:'PATCH',body:JSON.stringify(fields)});
    if(!updated.length)fail('La ficha cambió en otra ventana; recarga.',409);
  }else await db('jimport_ml_listings',{method:'POST',body:JSON.stringify({seller_id:seller,product_id:id,...fields})});
  return {status:fields.status,valid,detail,draft};
}
async function autoPrepare(p,token,row,mode){
  const seller=String(token.seller),id=p.id;
  if(row&&['published','publishing','uncertain'].includes(row.status))return {status:row.status,item_id:row.item_id,detail:'Ya registrada; no se modifica.'};
  if(!['free','classic','auto'].includes(mode))fail('Selecciona una modalidad.');
  // Existing drafts rejected solely for the obsolete payload can be revalidated without repeating prediction.
  const prev=row?.draft;
  if(row?.status==='failed'&&String(row.detail).includes('[family_name]')&&prev&&p.quantity>0&&Number(p.price)>0&&photoUrls(p).length&&
    ((mode==='free'&&prev.listing_type_id==='free')||(mode==='classic'&&prev.listing_type_id==='gold_special')||(mode==='auto'&&['free','gold_special'].includes(prev.listing_type_id)))){
    const payload=prepare(p,{...prev,price:Number(p.price),available_quantity:p.quantity});
    const valid=await ml('/items/validate',token.access,{method:'POST',body:JSON.stringify(payload)});
    if(valid.status===429||valid.status>=500||valid.status===401)fail('Mercado Libre no permite validar ahora (HTTP '+valid.status+'). Reintenta.',503);
    if(valid.status===403)return savePreparation(seller,id,row,payload,'REVISAR: Mercado Libre HTTP 403 · '+JSON.stringify(valid.body,(k,v)=>/token|secret|authorization/i.test(k)?'[redactado]':v).replace(/APP_USR-[\w-]+/g,'[redactado]').slice(0,1200),false);
    return savePreparation(seller,id,row,payload,valid.ok?'VALIDADO: categoría '+payload.category_id+' · '+payload.listing_type_id:'REVISAR: '+explainValidation(valid),valid.ok);
  }
  const localMissing=[];
  if(!(Number(p.price)>0))localMissing.push('precio no confirmado');
  if(!(p.quantity>0))localMissing.push('sin existencias');
  if(!photoUrls(p).length)localMissing.push('sin fotografías');
  if(localMissing.length)return savePreparation(seller,id,row,prev||null,'REVISAR: '+localMissing.join(', '),false);
  const pred=await ml('/sites/MEC/domain_discovery/search?limit=1&q='+eq([p.name,p.brand,p.model].filter(Boolean).join(' ').slice(0,160)),token.access);
  if(!pred.ok||!Array.isArray(pred.body))fail('No fue posible consultar la categoría. Intenta más tarde.',503);
  const category=pred.body[0]?.category_id;
  if(!/^MEC\d+$/.test(category||''))return savePreparation(seller,id,row,null,'REVISAR: no se encontró categoría ecuatoriana.',false);
  const [attrs,available]=await Promise.all([ml('/categories/'+category+'/attributes',token.access),ml('/users/'+eq(seller)+'/available_listing_types?category_id='+category,token.access)]);
  if(!attrs.ok||!Array.isArray(attrs.body)||!available.ok||!Array.isArray(available.body.available))fail('No se pudieron consultar atributos o modalidades. Reintenta.',503);
  const types=available.body.available.filter(t=>t.remaining_listings===null||t.remaining_listings===undefined||Number(t.remaining_listings)>0).map(t=>t.id);
  const type=mode==='free'?(types.includes('free')?'free':null):mode==='classic'?(types.includes('gold_special')?'gold_special':null):types.includes('free')?'free':types.includes('gold_special')?'gold_special':null;
  const base={category_id:category,listing_type_id:type||'',price:Number(p.price),available_quantity:p.quantity,attributes:knownAttributes(p,attrs.body)};
  const missing=[];
  if(!type)missing.push('modalidad seleccionada no disponible');
  if(!(base.price>0))missing.push('precio no confirmado');
  if(!(p.quantity>0))missing.push('sin existencias');
  if(!photoUrls(p).length)missing.push('sin fotografías');
  if(missing.length)return savePreparation(seller,id,row,base,'REVISAR: '+missing.join(', '),false);
  const payload=prepare(p,base);
  const valid=await ml('/items/validate',token.access,{method:'POST',body:JSON.stringify(payload)});
  if(valid.status===429||valid.status>=500||valid.status===401)fail('Mercado Libre no permite validar ahora (HTTP '+valid.status+'). Reintenta.',503);
    if(valid.status===403)return savePreparation(seller,id,row,payload,'REVISAR: Mercado Libre HTTP 403 · '+JSON.stringify(valid.body,(k,v)=>/token|secret|authorization/i.test(k)?'[redactado]':v).replace(/APP_USR-[\w-]+/g,'[redactado]').slice(0,1200),false);
  return savePreparation(seller,id,row,payload,valid.ok?'VALIDADO: categoría '+category+' · '+type:'REVISAR: '+explainValidation(valid),valid.ok);
}
function commercialDescription(p){
  const clean=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/https?:\/\/\S+|www\.\S+|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'').replace(/(?:\+?593|0)[\s().-]*(?:\d[\s().-]*){9,11}/g,'').replace(/\s+/g,' ').trim();
  const details=String(p.description||'').split(/\n+|<br\s*\/?\s*>|<\/p>/i).filter(line=>!/(whats\s*app|telefono|teléfono|contacto|instagram|facebook|tiktok|web|https?:|www\.|@|0992649832)/i.test(line)).map(clean).filter(Boolean).join('\n').slice(0,1800);
  return [clean(p.name),'','CARACTERÍSTICAS DEL PRODUCTO','- Marca: '+clean(p.brand),p.model?'- Modelo: '+clean(p.model):'','- Condición: nuevo',details?'\nDETALLES\n'+details:'','\nJIMPORT | Tecnología y accesorios','Consulta disponibilidad y opciones de entrega directamente en Mercado Libre.'].filter(Boolean).join('\n').slice(0,3000);
}
async function runPreparationJob(id){
  // Only a service-role queued, expiring job may run. Publication requires the exact
  // separately configured, one-time job id, production live mode, free mode, and a validated row.
  if(process.env.VERCEL_ENV!=='production'||!secret()||typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))fail('Job no disponible.',404);
  const path='jimport_ml_prep_jobs?id=eq.'+eq(id);
  const [job]=await db(path);
  if(!job||Date.parse(job.expires_at)<Date.now())fail('Job no disponible.',404);
  const publishing=live()&&job.mode==='free'&&id===process.env.JIMPORT_ML_PUBLISH_JOB_ID;
  if(id===process.env.JIMPORT_ML_PUBLISH_JOB_ID&&!publishing)fail('Publicación real desactivada.',403);
  if(job.cursor>=job.ids.length)return {done:true,processed:job.cursor,total:job.ids.length};
  if(job.locked)return {busy:true,processed:job.cursor,total:job.ids.length};
  const claimed=await db(path+'&locked=eq.false&cursor=eq.'+eq(job.cursor),{method:'PATCH',body:JSON.stringify({locked:true,last_error:null})});
  if(!claimed.length)return {busy:true,processed:job.cursor,total:job.ids.length};
  let cursor=job.cursor;
  try{
    const [row]=await db(uidPath(job.uid)+'&session_id=eq.'+eq(job.session_ref));
    const token=row&&unseal(row.encrypted_token);
    if(!token)fail('Sesión autorizada no disponible.',409);
    const freshToken=await fresh({row,token});
    const end=Math.min(job.ids.length,cursor+(publishing?3:5));
    for(;cursor<end;cursor++){
      if(publishing){
        const pid=job.ids[cursor],seller=String(freshToken.seller);
        const [entry]=await db(listingPath(seller,pid));
        if(entry?.status==='pending'&&String(entry.detail).startsWith('VALIDADO:')&&entry.draft?.listing_type_id==='free'){
          const p=await catalog(pid);
          if(!(Number(p.price)>0)||!(p.quantity>0)||!photoUrls(p).length){
            await savePreparation(seller,pid,entry,entry.draft,'REVISAR: precio, existencias o fotos cambiaron.',false);
          }else{
            const outcome=await listingAction({action:'publish',confirm:true,productId:pid,payload:{...entry.draft,price:Number(p.price),available_quantity:p.quantity}},freshToken);
            if(outcome.status==='uncertain'){
              const [latest]=await db(listingPath(seller,pid));
              // A specific 400 refusal for the free listing type remains blocked for
              // reconciliation; continue with other independently authorized products.
              if(!String(latest?.detail).includes('HTTP 400): Listing type is temporarily unavailable'))fail('Creación incierta: comprobar SKU antes de continuar.',409);
            }
          }
        }else if(entry?.status==='uncertain'||entry?.status==='publishing'){
          if(entry.status!=='uncertain'||!String(entry.detail).includes('HTTP 400): Listing type is temporarily unavailable'))fail('Publicación incierta: comprobar SKU antes de continuar.',409);
        }
      }else await listingAction({action:'autoPrepare',mode:job.mode,productId:job.ids[cursor]},freshToken);
      await db(path,{method:'PATCH',body:JSON.stringify({cursor:cursor+1})});
    }
    return {done:cursor>=job.ids.length,processed:cursor,total:job.ids.length};
  }catch(e){
    await db(path,{method:'PATCH',body:JSON.stringify({last_error:String(e.status?e.message:'Error temporal').slice(0,300)})}).catch(()=>{});
    return {done:false,processed:cursor,total:job.ids.length,blocked:true};
  }finally{await db(path,{method:'PATCH',body:JSON.stringify({locked:false})}).catch(()=>{});}
}
async function freePublicationCheck(seller,payload,token){
  if(payload.listing_type_id!=='free')return 'Solo está autorizada la modalidad gratuita.';
  const available=await ml('/users/'+eq(seller)+'/available_listing_types?category_id='+eq(payload.category_id),token.access);
  if(!available.ok||!Array.isArray(available.body.available))fail('No se pudo confirmar modalidad gratuita.',503);
  const type=available.body.available.find(v=>v.id==='free');
  if(!type||(type.remaining_listings!==null&&!(Number(type.remaining_listings)>0)))return 'Cupo gratuito no disponible.';
  const response=await ml('/sites/MEC/listing_prices?price='+eq(payload.price)+'&listing_type_id=free&category_id='+eq(payload.category_id),token.access);
  if(!response.ok)fail('No se pudo comprobar que la publicación sea gratuita.',503);
  const fees=Array.isArray(response.body)?response.body.find(v=>v.listing_type_id==='free'):response.body;
  const zero=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)===0;
  if(fees?.listing_type_id!=='free'||!zero(fees.listing_fee_amount)||!zero(fees.sale_fee_amount??fees.selling_fee_amount))return 'No se confirmó costo cero de publicación y venta.';
  return null;
}
async function listingAction(body,token){
  const p=await catalog(body.productId),seller=String(token.seller),id=p.id,path=listingPath(seller,id);
  const [row]=await db(path);
  if(body.action==='autoPrepare')return autoPrepare(p,token,row,body.mode);
  if(body.action==='sync'){
    if(!live()||body.confirm!==true)fail('Envío real desactivado.',403);
    if(row?.status!=='published'||!/^MEC\d+$/.test(row.item_id||''))fail('No hay publicación vinculada.',409);
    const current=await ml('/items/'+row.item_id,token.access);
    if(!current.ok||String(current.body.seller_id)!==seller)fail('No se pudo verificar la publicación.',409);
    if(!(Number(p.price)>0)||!Number.isInteger(p.quantity))fail('Precio o stock web sin confirmar.');
    const update=await ml('/items/'+row.item_id,token.access,{method:'PUT',body:JSON.stringify({price:Number(p.price),available_quantity:p.quantity})});
    if(!update.ok)fail('Mercado Libre rechazó la actualización de precio o stock.',409);
    return {status:'published',item_id:row.item_id,detail:'Precio y stock actualizados desde la web.'};
  }
  if(body.action==='reconcile'){
    const found=await searchSku(token,p);
    if(!found)return {status:row?.status||'pending',detail:'Sin coincidencia de SKU. Los envíos inciertos siguen bloqueados.'};
    if(!row)await db('jimport_ml_listings',{method:'POST',body:JSON.stringify({seller_id:seller,product_id:id,status:'published',item_id:found})});
    else if(row.status!=='publishing'||Date.now()-Date.parse(row.updated_at)>600000)await record(seller,id,{status:'published',item_id:found,detail:'Vinculada por SKU'});
    else fail('Hay un envío en curso. No se modificó su registro.',409);
    return {status:'published',item_id:found};
  }
  const payload=prepare(p,body.payload);
  if(body.action==='save'){
    if(row&&['publishing','uncertain','published'].includes(row.status))return {status:row.status,item_id:row.item_id};
    if(!row)await db('jimport_ml_listings',{method:'POST',body:JSON.stringify({seller_id:seller,product_id:id,status:'pending',draft:payload})});
    else await db(path+'&status=in.(pending,failed)',{method:'PATCH',body:JSON.stringify({draft:payload,status:'pending',detail:'Borrador editado; requiere validación'})});
    return {status:'pending'};
  }
  if(body.action==='validate'){
    const result=await ml('/items/validate',token.access,{method:'POST',body:JSON.stringify(payload)});
    if(!row||['pending','failed'].includes(row.status))await savePreparation(seller,id,row,payload,result.ok?'VALIDADO: ficha comprobada':'REVISAR: '+explainValidation(result),result.ok);
    return {valid:result.ok,details:result.body,httpStatus:result.status};
  }
  if(!live()||body.confirm!==true)fail('Envío real desactivado.',403);
  if(row?.status==='published')return {status:'published',item_id:row.item_id,detail:'Ya publicada; no se duplica.'};
  if(['publishing','uncertain'].includes(row?.status))fail('Envío en curso o incierto. Usa comprobar SKU; no se repetirá.',409);
  const found=await searchSku(token,p);
  if(found){
    if(!row)await db('jimport_ml_listings',{method:'POST',body:JSON.stringify({seller_id:seller,product_id:id,status:'published',item_id:found})});
    else await db(path+'&status=in.(pending,failed)',{method:'PATCH',body:JSON.stringify({status:'published',item_id:found})});
    return {status:'published',item_id:found,detail:'Publicación existente vinculada.'};
  }
  const freeError=await freePublicationCheck(seller,payload,token);
  if(freeError)return savePreparation(seller,id,row,payload,'REVISAR: '+freeError,false);
  const validation=await ml('/items/validate',token.access,{method:'POST',body:JSON.stringify(payload)});
  if(!validation.ok){
    if(validation.status===401||validation.status===429||validation.status>=500)fail('No fue posible revalidar antes de publicar.',503);
    return savePreparation(seller,id,row,payload,'REVISAR: '+explainValidation(validation),false);
  }
  if(!row)await db('jimport_ml_listings',{method:'POST',body:JSON.stringify({seller_id:seller,product_id:id,status:'publishing',draft:payload})});
  else {
    const lock=await db(path+'&status=in.(pending,failed)',{method:'PATCH',body:JSON.stringify({status:'publishing',draft:payload})});
    if(!lock.length)fail('Otro envío ha tomado esta ficha.',409);
  }
  // Once claimed, a network failure must never cause a second creation.
  try{
    const result=await ml('/items',token.access,{method:'POST',body:JSON.stringify(payload)});
    if(!result.ok||!/^MEC\d+$/.test(result.body.id||'')){
      await record(seller,id,{status:'uncertain',detail:'Respuesta de creación no confirmada (HTTP '+result.status+'): '+explainValidation(result).slice(0,900)+' · Comprueba el SKU.'});
      return {status:'uncertain',detail:'Creación no confirmada; no se reintentará automáticamente.'};
    }
    await record(seller,id,{status:'published',item_id:result.body.id,detail:'Publicada; descripción pendiente'});
    let descriptionOK=false;
    try{const d=await ml('/items/'+result.body.id+'/description',token.access,{method:'POST',body:JSON.stringify({plain_text:commercialDescription(p)})});descriptionOK=d.ok;}catch{}
    const detail=descriptionOK?'Publicada con descripción comercial':'Publicada; descripción pendiente de revisar';
    await record(seller,id,{status:'published',item_id:result.body.id,detail}).catch(()=>{});
    return {status:'published',item_id:result.body.id,detail};
  }catch{
    await record(seller,id,{status:'uncertain',detail:'Resultado incierto; revisar SKU.'}).catch(()=>{});
    return {status:'uncertain',detail:'Resultado incierto; no repetir.'};
  }
}
async function admin(req){
  const auth=req.headers.authorization||'';
  if(!/^Bearer [^\s]+$/.test(auth))fail('Inicia sesión como administrador.',401);
  const headers={apikey:KEY,Authorization:auth};
  const [user,role]=await Promise.all([json(DB+'/auth/v1/user',{headers}),json(DB+'/rest/v1/rpc/jimport_is_admin',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'})]);
  if(!user.ok||!user.body.id||!role.ok||role.body!==true)fail('Acceso exclusivo para administradores.',403);
  return user.body.id;
}
async function exchange(params){
  const r=await json(API+'/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:CLIENT,client_secret:secret()})});
  if(!r.ok||!r.body.access_token||!r.body.refresh_token)fail('Mercado Libre no autorizó la conexión. Comprueba la aprobación o vuelve a conectar.',409);
  return {access:r.body.access_token,refresh:r.body.refresh_token,expiry:Date.now()+Number(r.body.expires_in||21600)*1000};
}
async function ml(path,token,options={}){return json(API+path,{...options,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}});}
function redirect(res,result){res.statusCode=303;res.setHeader('Location',ORIGIN+'/admin.html?ml='+result+'#jimportMLPanel');res.end();}
async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
  try{
    if(req.method==='GET'&&req.query?.prepare_job)return reply(res,200,await runPreparationJob(req.query.prepare_job));
    if(req.method==='GET'){
      if(!secret())return redirect(res,'config');
      const state=unseal(cookie(req,'jml_state'));
      setCookies(res,[['jml_state','',0]]);
      if(!state||state.exp<Date.now()||typeof req.query?.state!=='string'||req.query.state!==state.state||typeof req.query?.code!=='string')return redirect(res,'error');
      const token=await exchange({grant_type:'authorization_code',code:req.query.code,redirect_uri:REDIRECT,code_verifier:state.verifier});
      const me=await ml('/users/me',token.access);
      if(!me.ok||me.body.site_id!=='MEC')return redirect(res,'country');
      const sid=rand();
      await db('jimport_ml_sessions?on_conflict=uid',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({uid:state.uid,session_id:sid,encrypted_token:seal({...token,seller:me.body.id,nickname:me.body.nickname}),revision:rand(),refreshing:false})});
      setCookies(res,[['jml_state','',0],['jml_session',seal({uid:state.uid,sid}),30*86400]]);
      return redirect(res,'connected');
    }
    if(req.method!=='POST')return reply(res,405,{error:'Método no permitido.'});
    if(req.headers.origin!==ORIGIN)return reply(res,403,{error:'Origen no autorizado.'});
    const uid=await admin(req);
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
    const s=secret()?await session(req,uid):null;
    if(body.action==='status')return reply(res,200,{configured:!!secret(),connected:!!s,seller:s?.token.nickname||null,livePublishing:live()});
    if(body.action==='disconnect'){if(s)await db(uidPath(uid)+'&session_id=eq.'+eq(s.row.session_id),{method:'DELETE'});setCookies(res,[['jml_state','',0],['jml_session','',0]]);return reply(res,200,{connected:false});}
    if(!secret())fail('Pendiente: configurar el secreto de la aplicación en Vercel.',503);
    if(body.action==='connect'){
      const state=rand(),verifier=rand();
      setCookies(res,[['jml_state',seal({uid,state,verifier,exp:Date.now()+600000}),600]]);
      const url=new URL('https://auth.mercadolibre.com.ec/authorization');
      url.search=new URLSearchParams({response_type:'code',client_id:CLIENT,redirect_uri:REDIRECT,state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}).toString();
      return reply(res,200,{url:url.toString()});
    }
    if(!s)fail('Conecta primero tu cuenta de Mercado Libre Ecuador.',401);
    if(!['metadata','validate','save','history','publish','sync','reconcile','autoPrepare'].includes(body.action))fail('Acción no disponible.',403);
    if(body.action==='history'){
      const offset=Number(body.offset||0);
      if(!Number.isSafeInteger(offset)||offset<0)fail('Página inválida.');
      return reply(res,200,{rows:await db(listingPath(s.token.seller)+'&select=product_id,status,item_id,detail,draft&order=product_id&limit=500&offset='+offset)});
    }
    const token=await fresh(s);
    if(body.action==='metadata'){
      const title=String(body.title||'').trim().slice(0,120);
      const [types,cats]=await Promise.all([ml('/sites/MEC/listing_types',token.access),ml('/sites/MEC/domain_discovery/search?q='+encodeURIComponent(title),token.access)]);
      return reply(res,200,{types:types.ok?types.body:[],categories:cats.ok?cats.body:[]});
    }
    return reply(res,200,await listingAction(body,token));
  }catch(e){if(req.method==='GET'&&req.query?.prepare_job)return reply(res,e.status||500,{error:'Job no disponible.'});if(req.method==='GET')return redirect(res,'error');return reply(res,e.status||500,{error:e.status?e.message:'No se pudo completar la consulta. Intenta nuevamente.'});}
}
module.exports=handler;
module.exports._test={seal,unseal,prepare,photoUrls,live,knownAttributes,explainValidation,commercialDescription,validGTIN,gtinFromLink};
