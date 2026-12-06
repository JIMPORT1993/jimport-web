// Búsqueda de candidatos en el catálogo Shopify público de NOVUS.
// Solo consulta datos públicos; nunca actualiza Supabase ni el catálogo JIMPORT.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jzthabpvevvustttlreb.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
const clean = (v, n=240) => String(v ?? '').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,n);
function tokens(s){return clean(s,500).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(x=>x.length>1);}
function imageUrl(value){let raw='';if(typeof value==='string')raw=value;else if(value&&typeof value==='object')raw=value.url||value.src||value.original_src||value.transformedSrc||'';raw=String(raw||'').trim();if(!raw)return '';if(raw.startsWith('//'))return 'https:'+raw;try{return new URL(raw,'https://novus.com.ec').href;}catch{return '';}}
async function productImageFromDetail(handle){try{const url='https://novus.com.ec/products/'+encodeURIComponent(handle)+'.js';const r=await fetch(url,{headers:{'Accept':'application/json','User-Agent':'Mozilla/5.0 (compatible; JIMPORTCatalogMatcher/1.1)'},signal:AbortSignal.timeout(6500)});if(!r.ok)return [];const p=await r.json();const list=[p.featured_image,p.image,...(Array.isArray(p.images)?p.images:[])].map(imageUrl).filter(Boolean);return [...new Set(list)].slice(0,8);}catch{return [];}}
function scoreProduct(product, candidate){
 const model=tokens(product.model||'').join(' '), name=tokens(product.name||''), brand=tokens(product.brand||'');
 const title=tokens(candidate.title||''), vendor=tokens(candidate.vendor||''), variant=(candidate.variants||[]).flatMap(v=>tokens(v.sku+' '+v.title));
 let score=0, reasons=[];
 if(model){const m=model.split(' ').filter(Boolean);const hay=[...title,...variant].join(' ');if(hay.includes(model)){score+=75;reasons.push('modelo/SKU coincide');}else if(m.length&&m.every(x=>hay.includes(x))){score+=55;reasons.push('partes del modelo coinciden');}}
 if(brand.length&&brand.some(x=>vendor.includes(x)||title.includes(x))){score+=12;reasons.push('marca coincide');}
 const useful=name.filter(x=>!['ugreen','anker','dji','jbl','cable','cargador','adaptador','usb','tipo','para','con'].includes(x));
 const overlap=useful.filter(x=>title.includes(x)).length;
 if(useful.length){const ratio=overlap/useful.length;score+=Math.round(ratio*25);if(ratio>=.45)reasons.push('nombre similar');}
 if(candidate.available===false)reasons.push('sin disponibilidad indicada');
 return {score:Math.min(99,score),reasons};
}
async function authenticate(token){
 const r=await fetch(SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/user',{headers:{apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+token},signal:AbortSignal.timeout(6500)});
 return r.ok;
}
async function searchNovus(query){
 const u=new URL('https://novus.com.ec/search/suggest.json');
 u.searchParams.set('q',query);u.searchParams.set('resources[type]','product');u.searchParams.set('resources[limit]','10');u.searchParams.set('resources[options][unavailable_products]','last');u.searchParams.set('resources[options][fields]','title,product_type,variants.sku,vendor,tag');
 const r=await fetch(u.href,{headers:{'Accept':'application/json','User-Agent':'Mozilla/5.0 (compatible; JIMPORTCatalogMatcher/1.0)','Accept-Language':'es-EC,es;q=0.9'},signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw new Error('NOVUS respondió HTTP '+r.status);
 const j=await r.json();return j?.resources?.results?.products||[];
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido.'});
 const token=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 if(!token)return res.status(401).json({error:'Inicia sesión como administrador.'});
 try{if(!await authenticate(token))return res.status(401).json({error:'Sesión no válida. Vuelve a iniciar sesión.'});}catch{return res.status(503).json({error:'No se pudo validar la sesión del administrador.'});}
 const p=req.body?.product||{};const name=clean(p.name,180),brand=clean(p.brand,80),model=clean(p.model,80);
 if(!name&&!model)return res.status(400).json({error:'El producto no tiene nombre ni modelo para buscar.'});
 const queries=[];if(model)queries.push([brand,model].filter(Boolean).join(' '));queries.push([brand,name].filter(Boolean).join(' '));
 const seen=new Map();let searchErrors=[];
 for(const q of [...new Set(queries)]){try{const items=await searchNovus(q);for(const x of items){const handle=String(x.handle||'');if(!handle)continue;const url='https://novus.com.ec/products/'+encodeURIComponent(handle);if(!seen.has(url))seen.set(url,{title:clean(x.title,220),vendor:clean(x.vendor,80),handle,url,image:imageUrl(x.image||x.featured_image||x.featuredImage||x.images?.[0]),images:[x.image,x.featured_image,x.featuredImage,...(Array.isArray(x.images)?x.images:[])].map(imageUrl).filter(Boolean),available:x.available!==false,price:clean(x.price,40),variants:Array.isArray(x.variants)?x.variants.slice(0,12).map(v=>({title:clean(v.title,100),sku:clean(v.sku,80)})):[]});}}catch(e){searchErrors.push(clean(e.message,180));}}
 let candidates=[...seen.values()].map(c=>({...c,...scoreProduct({name,brand,model},c)})).sort((a,b)=>b.score-a.score).slice(0,10);
 // Shopify Predictive Search a veces omite la miniatura; recupera las imágenes del JSON público del producto.
 candidates=await Promise.all(candidates.map(async c=>{if(!c.image){const images=await productImageFromDetail(c.handle);c.images=images;c.image=images[0]||'';}else if(!c.images?.length)c.images=[c.image];return c;}));
 return res.status(200).json({product:{name,brand,model},candidates,searchErrors,source:'NOVUS Shopify Search',searched_queries:[...new Set(queries)]});
}
