/* JIMPORT ERP exchange. Private administrator only. Existing product content is not overwritten.
   The database applies selected rows in one transaction through an RLS-protected invoker RPC. */
(function(root){
"use strict";
const text=v=>String(v??"").trim(),key=v=>text(v).toLocaleLowerCase("es"),norm=v=>key(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const head=v=>key(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[_/]+/g," ").replace(/\s+/g," ").trim();
const aliases={sku:["sku","sku erp","codigo"],barcode:["barcode","codigo de barras","codigo barras","ean"],barcode2:["barcode2","codigo de barras 2","codigo de barras alternativo 1"],barcode3:["barcode3","codigo de barras 3","codigo de barras alternativo 2"],name:["name","nombre","producto"],brand:["brand","marca"],model:["model","modelo","modelo sku web"],category:["category","categoria"],stock:["stock","quantity","cantidad","cantidad disponible"],min:["min","minimo","stock minimo"],price:["price","precio","precio publico usd"],cost:["cost","costo","costo de llegada registrado usd"],image_url:["image url","url de imagen"],description:["description","descripcion"],web_id:["web id","id producto web"]};
const BARS=['barcode','barcode2','barcode3'];
const barValues=r=>BARS.map(k=>text(r?.[k])).filter(Boolean);
const barFields=a=>Object.fromEntries(BARS.map((k,i)=>[k,a[i]||null]));
const expected=l=>Object.fromEntries(BARS.map(k=>['expected_'+k,l?.[k]||""]));
function mergeBars(l,r){const out=barValues(l);for(const v of barValues(r))if(!out.some(a=>key(a)===key(v)))out.push(v);if(out.length>3)throw Error("Ya hay 3 códigos distintos. Revisa los códigos en la ficha.");return out}
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
function sheetName(book){return book.SheetNames.find(n=>["inventario","codigos"].includes(norm(n)))}
function isERP(book,XLSX){const n=sheetName(book);if(!n)return false;const h=XLSX.utils.sheet_to_json(book.Sheets[n],{header:1,blankrows:false,defval:"",range:0})[0]||[];return h.some(v=>aliases.sku.includes(head(v)))}
function readRows(book,XLSX){
 const n=sheetName(book);if(!n)throw Error("No se encontró la hoja Inventario o Codigos.");
 const sheet=book.Sheets[n],range=XLSX.utils.decode_range(sheet["!ref"]||"A1:A1");if(range.e.r>5000||range.e.c>50)throw Error("Máximo 5000 filas y 50 columnas.");
 const rows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:"",blankrows:true,raw:true});
 const h=(rows.shift()||[]).map(head),idx={};
 for(const [k,as] of Object.entries(aliases)){const hits=h.map((v,i)=>as.includes(v)?i:-1).filter(i=>i>=0);if(hits.length>1)throw Error("Columna repetida: "+k);if(hits.length)idx[k]=hits[0]}
 if(idx.sku===undefined)throw Error("Falta SKU.");
 function val(row,k,i){let j=idx[k];if(j===undefined)return "";const cell=sheet[XLSX.utils.encode_cell({r:i+1,c:j})];if(cell?.f)throw Error("Fila "+(i+2)+": no se admiten fórmulas.");return row[j]}
 let seen=new Set(),bars=new Set(),out=[];
 const number=(v,name,integer)=>{if(v===""||v==null)return null;let n=typeof v==="number"?v:Number(text(v).replace(",","."));if(!Number.isFinite(n)||n<0||(integer? !Number.isSafeInteger(n)||n>1e9:Math.abs(n*100-Math.round(n*100))>1e-5||n>1e7))throw Error(name+" inválido");return n};
 for(let i=0;i<rows.length;i++){const row=rows[i];if(!row.some(v=>v!==""&&v!=null))continue;let r={line:i+2};
  try{
   for(const k of ["sku",...BARS,"name","brand","model","category","image_url","description","web_id"]){
    const v=val(row,k,i);if(["sku",...BARS].includes(k)&&v!==""&&v!=null&&typeof v!=="string")throw Error(k+" debe ser texto para conservar ceros");
    r[k]=text(v);
    const limits={sku:80,barcode:80,barcode2:80,barcode3:80,name:120,brand:60,model:80,category:100,image_url:2000,description:5000,web_id:36};
    if(r[k].length>limits[k]||(/[\x00-\x1f\x7f]/.test(r[k])&&k!=="description"))throw Error(k+" inválido o demasiado largo");
   }
   if(!r.sku)throw Error("SKU vacío");if(r.web_id&&!uuid.test(r.web_id))throw Error("ID web inválido");
   if(r.image_url&& !/^https?:\/\//i.test(r.image_url))throw Error("URL de imagen inválida");
   if(seen.has(key(r.sku)))throw Error("SKU repetido en el archivo: "+r.sku);seen.add(key(r.sku));
   for(const b of barValues(r)){if(!/^[\x21-\x7e]{1,80}$/.test(b))throw Error("Código inválido: "+b);if(bars.has(key(b)))throw Error("Código repetido: "+b);bars.add(key(b))}
   for(const k of ["stock","min","price","cost"])r[k]=number(val(row,k,i),k,["stock","min"].includes(k));
  }catch(e){r.error=e.message}
  out.push(r);
 }
 if(!out.length)throw Error("No hay filas de productos.");
 // Repeated identification is a file-wide error, not permission to import one of the duplicates.
 const owners=new Map();for(const r of out)for(const c of new Set([r.sku,...barValues(r)].filter(Boolean).map(key))){if(!owners.has(c))owners.set(c,new Set());owners.get(c).add(r.line)}
 for(const r of out)if([r.sku,...barValues(r)].some(c=>owners.get(key(c))?.size>1))r.error="Identificador repetido en el Excel; revisa ambas filas.";
 return out
}
function plan(rows,snapshot,skuFor,options={stock:true,price:true,cost:false}){
 const entries=snapshot.products,inv=new Map(snapshot.inventory.map(x=>[String(x.product_id),x])),links=new Map(snapshot.links.map(x=>[String(x.product_id),x]));
 const bySku=new Map(),byBar=new Map(),byId=new Map(entries.map(p=>[String(p.id).toLowerCase(),p]));
 for(const p of entries){const l=links.get(String(p.id)),s=key(skuFor(p,l));if(bySku.has(s))throw Error("SKU web repetido: "+s);bySku.set(s,p);for(const b of barValues(l))byBar.set(key(b),p)}
 let actions=[],issues=[],targets=new Map();
 for(const r of rows){
  const block=reason=>issues.push({line:r.line,sku:r.sku||"—",name:r.name||"",reason});
  if(r.error){block(r.error);continue}
  let p=bySku.get(key(r.sku)),pId=r.web_id?byId.get(key(r.web_id)):null;
  const found=[p,pId,byBar.get(key(r.sku)),...barValues(r).flatMap(b=>[byBar.get(key(b)),bySku.get(key(b))])].filter(Boolean);
  if(found.some(a=>a.id!==found[0].id)){block("SKU, ID web o barras corresponden a productos distintos.");continue}
  const pBar=found[0]||null;
  if(r.web_id&&!pId){block("El ID web no existe; revisa antes de volver a crear.");continue}
  if([p,pId,pBar].filter(Boolean).some(v=>v.id!==(p||pId||pBar).id)){block("SKU, ID web o barras apuntan a fichas distintas.");continue}
  p=p||pId||pBar;
  if(!p&&r.name){
    const same=entries.filter(e=>norm(e.name)===norm(r.name)||(r.brand&&r.model&&norm(e.brand)===norm(r.brand)&&norm(e.model)===norm(r.model)));
    if(same.length){block("Posible duplicado existente: "+same.slice(0,2).map(e=>e.name).join(" / ")+". Usa el SKU exportado desde la web.");continue}
  }
  if(p){
    const l=links.get(String(p.id)),stable=skuFor(p,l);
    if(key(stable)!==key(r.sku)){block("Esta ficha tiene un SKU diferente: "+stable+". Usa el SKU de la web.");continue}
    const v=inv.get(String(p.id));
    if((options.stock&&(r.stock!==null||r.min!==null)||options.cost&&r.cost!==null)&&!v){block("No hay inventario privado para esta ficha; complétalo en la web.");continue}
    let merged;try{merged=mergeBars(l,r)}catch(e){block(e.message);continue}
    const a={id:p.id,sku:stable,...barFields(merged),...expected(l),expected_name:p.name,expected_price:Number(p.price),expected_quantity:v?.quantity??null,expected_min:v?.min_quantity??null,expected_cost:v?.landed_cost??null,quantity:r.stock,min_quantity:r.min,cost:r.cost,price:r.price,
      update_stock:!!options.stock&&(r.stock!==null||r.min!==null),update_price:!!options.price&&r.price!==null&&r.price>0,update_cost:!!options.cost&&r.cost!==null};
    const changes=[];if(a.update_stock&&r.stock!==null&&r.stock!==Number(v?.quantity))changes.push("Stock "+v.quantity+" → "+r.stock);
    if(a.update_stock&&r.min!==null&&r.min!==Number(v?.min_quantity))changes.push("Mínimo "+v.min_quantity+" → "+r.min);
    if(a.update_price&&r.price!==Number(p.price))changes.push("Precio $"+Number(p.price).toFixed(2)+" → $"+r.price.toFixed(2));
    if(a.update_cost&&r.cost!==Number(v?.landed_cost))changes.push("Costo privado actualizado");
    if(BARS.some(k=>text(a[k])!==text(l?.[k])))changes.push("Barras: "+merged.join(" / "));
    if(!l)changes.push("Vincular SKU");
    if(!changes.length){issues.push({line:r.line,sku:r.sku,name:p.name,reason:"Sin cambios",unchanged:true});continue}
    actions.push({row:r,kind:"update",label:p.name,changes,payload:a});
    if(!targets.has(p.id))targets.set(p.id,[]);targets.get(p.id).push(r.line);
  }else{
    if(!r.name||!r.brand||r.price===null||r.price<=0||r.stock===null){block("Producto nuevo: completa nombre, marca, precio positivo y stock en el ERP.");continue}
    actions.push({row:r,kind:"new",label:r.name,changes:["Nuevo oculto","Marca "+r.brand,"Stock "+r.stock,"Precio $"+r.price.toFixed(2)],payload:{id:null,sku:r.sku,...barFields(barValues(r)),name:r.name,brand:r.brand,model:r.model||r.sku,category:r.category||"VARIOS",image_url:r.image_url||null,description:r.description||null,quantity:r.stock,min_quantity:r.min,cost:r.cost,price:r.price}});
  }
 }
 const dupTargets=new Set([...targets.values()].filter(v=>v.length>1).flat());
 if(dupTargets.size){actions=actions.filter(a=>{if(dupTargets.has(a.row.line)){issues.push({line:a.row.line,sku:a.row.sku,name:a.label,reason:"Dos filas apuntan a la misma ficha."});return false}return true})}
 // Detect duplicate new names/model within the file and do not submit either.
 const newKeys=new Map();for(const a of actions.filter(x=>x.kind==="new"))for(const k of ["name:"+norm(a.row.name),"model:"+norm(a.row.brand)+"|"+norm(a.payload.model)]){if(!newKeys.has(k))newKeys.set(k,[]);newKeys.get(k).push(a.row.line)}
 const dupNew=new Set([...newKeys.values()].filter(x=>x.length>1).flat());if(dupNew.size)actions=actions.filter(a=>{if(dupNew.has(a.row.line)){issues.push({line:a.row.line,sku:a.row.sku,name:a.label,reason:"Posible duplicado de nombre/modelo dentro del archivo."});return false}return true});
 return {actions,issues}
}
function review(rows,snapshot,skuFor,options={}){
 return new Promise(resolve=>{
  const dialog=document.createElement("dialog");dialog.style.cssText="width:min(1080px,94vw);max-height:90vh;overflow:auto;border:1px solid #cad5e1;border-radius:16px;padding:22px;background:#f4f8fc;color:#142438;box-shadow:0 18px 65px #0005";
  const e=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  dialog.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:start"><div><h2 style="margin:0">Importar desde JIMPORT ERP</h2><p>Las fichas existentes conservan nombre, marca, categoría, fotos y descripción. Los artículos nuevos quedan ocultos hasta que los actives.</p></div><button type="button" id="erpCancel" class="button button-outline">Cancelar</button></div><div style="display:flex;flex-wrap:wrap;gap:16px;padding:12px;background:white;border-radius:10px"><label><input id="erpStock" type="checkbox"> Actualizar stock y mínimo</label><label><input id="erpPrice" type="checkbox"> Actualizar precio público</label><label><input id="erpCost" type="checkbox"> Actualizar costo privado</label></div><p id="erpSummary" role="status"></p><div style="max-height:48vh;overflow:auto;border:1px solid #d0dbe8;background:white;border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left"><thead><tr><th>Aplicar</th><th>SKU / fila</th><th>Producto</th><th>Cambios o motivo</th></tr></thead><tbody id="erpPreview"></tbody></table></div><p>Revisa que las cantidades y precios correspondan al inventario actual. No se borrarán productos.</p><button class="button" id="erpApply" type="button">Confirmar selección</button>';
  document.body.append(dialog);const d=id=>dialog.querySelector("#"+id);let work,done=false;
  if(options.receivedAt){
   const when=new Date(options.receivedAt);if(!Number.isNaN(when.getTime())){
    const info=document.createElement("p");info.textContent="Datos del ERP recibidos: "+when.toLocaleString("es-EC",{timeZone:"America/Guayaquil"})+". Confirma pronto; si hay nuevas ventas, vuelve a consultar.";
    dialog.querySelector("#erpSummary").before(info)
   }
  }
  function draw(){work=plan(rows,snapshot,skuFor,{stock:d("erpStock").checked,price:d("erpPrice").checked,cost:d("erpCost").checked});
   d("erpSummary").textContent=work.actions.filter(a=>a.kind==="new").length+" nuevos ocultos · "+work.actions.filter(a=>a.kind==="update").length+" existentes para actualizar · "+work.issues.filter(a=>!a.unchanged).length+" necesitan revisar · "+work.issues.filter(a=>a.unchanged).length+" sin cambios.";
   d("erpPreview").innerHTML=work.actions.map((a,i)=>'<tr style="border-bottom:1px solid #e3e9ef"><td style="padding:7px"><input type="checkbox" data-erp-row="'+i+'" checked aria-label="Aplicar '+e(a.row.sku)+'"></td><td style="padding:7px">'+e(a.row.sku)+'</td><td style="padding:7px">'+e(a.label)+'</td><td style="padding:7px">'+e(a.changes.join(" · "))+'</td></tr>').join("")+work.issues.map(a=>'<tr style="border-bottom:1px solid #e3e9ef"><td></td><td style="padding:7px">'+e(a.sku)+' · '+a.line+'</td><td style="padding:7px">'+e(a.name)+'</td><td style="padding:7px;color:'+(a.unchanged?"#57677a":"#a84823")+'">'+e(a.reason)+'</td></tr>').join("");
   d("erpApply").disabled=!work.actions.length;
  }
  function finish(value){if(done)return;done=true;dialog.close();dialog.remove();resolve(value)}
  for(const id of ["erpStock","erpPrice","erpCost"])d(id).onchange=draw;
  d("erpCancel").onclick=()=>finish(null);dialog.oncancel=evt=>{evt.preventDefault();finish(null)};
  d("erpApply").onclick=()=>{const selected=[...dialog.querySelectorAll("[data-erp-row]:checked")].map(x=>work.actions[Number(x.dataset.erpRow)].payload);if(!selected.length){d("erpSummary").textContent="Selecciona al menos un producto.";return}if(selected.length>500){d("erpSummary").textContent="Selecciona hasta 500 productos por operación.";return}finish({selected,issues:work.issues})};
  d("erpStock").checked=options.stock===true;draw();dialog.showModal()
 })
}
async function runRows(rows,client,note,options={}){
 const exporter=root.JIMPORT_ERP_EXPORT;if(!exporter)throw Error("Recarga el administrador: falta el módulo de intercambio ERP.");
 if(!rows.length){note("El ERP no tiene productos confirmados. No se modificó el catálogo.");return false}
 note("Verificando catálogo actual y SKU…");const snapshot=await exporter.fetchSnapshot(client);
 const decision=await review(rows,snapshot,exporter.skuFor,options);if(!decision){note("Importación cancelada; no se modificó ningún producto.");return false}
 if(options.receivedAt&&Date.now()-Date.parse(options.receivedAt)>300000)throw Error("La consulta de existencias tiene más de cinco minutos. Actualiza desde el ERP antes de confirmar.");
 note("Aplicando "+decision.selected.length+" productos en una sola transacción…");
 const {data,error}=await client.rpc("jimport_erp_import",{p_rows:decision.selected});if(error)throw Error("No se aplicó el lote. "+error.message);
 note("Actualización ERP: "+data.added+" nuevos ocultos, "+data.updated+" existentes actualizados/vinculados. "+decision.issues.filter(x=>!x.unchanged).length+" por revisar. No se borraron fotos ni fichas.");
 return true
}
async function run(book,XLSX,client,note){return runRows(readRows(book,XLSX),client,note)}
function remoteRows(rows,XLSX){
 if(!Array.isArray(rows)||rows.length>5000)throw Error("Respuesta de catálogo ERP inválida.");
 if(!rows.length)return [];
 const columns=Object.keys(aliases),aoa=[columns];
 for(const row of rows){
  if(!row||typeof row!=="object"||Array.isArray(row))throw Error("Producto ERP inválido.");
  aoa.push(columns.map(k=>row[k]??""));
 }
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(aoa),"Inventario");
 return readRows(book,XLSX);
}
async function requestCatalog(client,note,{wait=ms=>new Promise(r=>setTimeout(r,ms)),maxPolls=75,signal}={}){
 const {data:id,error}=await client.rpc("jimport_erp_request_catalog");
 if(error||!uuid.test(id||""))throw Error("No se pudo solicitar el catálogo. Revisa la conexión ERP. "+(error?.message||""));
 for(let i=0;i<maxPolls;i++){
  if(signal?.aborted)return null;
  const {data,error}=await client.rpc("jimport_erp_read_catalog",{p_request_id:id});
  if(signal?.aborted)return null;
  if(error)throw Error(error.message);
  if(data?.status==="ready")return data;
  if(data?.status==="replaced")throw Error("Otra actualización sustituyó esta solicitud. Vuelve a intentarlo.");
  if(data?.status==="expired")throw Error("Expiró la solicitud. Abre JIMPORT ERP V11.3 en la PC principal y vuelve a intentarlo.");
  if(data?.status!=="waiting")throw Error("Respuesta inesperada del ERP.");
  note("Esperando a la PC principal de JIMPORT ERP… ("+Math.min(225,i*3)+" s). Puedes pulsar Sincronizar ahora en el ERP para adelantar.");
  await wait(3000);
 }
 if(signal?.aborted)return null;
 throw Error("La PC principal no respondió. Abre JIMPORT ERP V11.3, verifica la conexión en Importar / exportar y vuelve a intentar. También puedes usar Importar Excel.");
}
async function runRemote(XLSX,client,note){
 const c=new AbortController(),dialog=document.createElement("dialog");
 dialog.style.cssText="width:min(520px,92vw);border:1px solid #cad5e1;border-radius:16px;padding:22px";
 dialog.innerHTML='<h2>Buscando productos en JIMPORT ERP</h2><p role="status" id="erpWait">Solicitando el catálogo a la PC principal…</p><button class="button button-outline" type="button">Cancelar</button>';
 const status=dialog.querySelector("#erpWait");
 function update(t){status.textContent=t;note(t)}
 dialog.querySelector("button").onclick=()=>c.abort();
 dialog.oncancel=e=>{e.preventDefault();c.abort()};
 document.body.append(dialog);dialog.showModal();
 let result;
 try{result=await requestCatalog(client,update,{signal:c.signal});}
 finally{dialog.close();dialog.remove()}
 if(!result){note("Actualización cancelada. No se modificó el catálogo.");return false}
 return runRows(remoteRows(result.rows,XLSX),client,note,{stock:true,receivedAt:result.received_at})
}
const api={isERP,readRows,plan,run,remoteRows,requestCatalog,runRemote};
if(typeof module==="object"&&module.exports)module.exports=api;else root.JIMPORT_ERP_SYNC=api;
})(typeof window!=="undefined"?window:globalThis);
