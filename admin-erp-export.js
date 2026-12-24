/* JIMPORT · Exportación privada para ERP V11.2.
 * Los 116 identificadores de la plantilla anterior conservan los SKU ya entregados al ERP.
 * Los nuevos productos reciben un SKU derivado de su UUID, independiente de cambios de modelo.
 * Exportación privada con inventario y costos; no realiza escrituras en Supabase.
 */
(function(root){
  "use strict";
  const livePricing=typeof module==="object"&&module.exports?require('./lib/live-price.js'):root.JIMPORT_LIVE_PRICE;
  const LEGACY_SKU = Object.freeze({
  "968a9d78-1154-4b56-a79d-efab1247b89f": "C2N6L4",
  "b427cf96-4c75-4201-962c-727b23b80dba": "A81F6H21",
  "cc66d816-e971-4413-ae9b-b66601ad6a6a": "322",
  "323c5b43-ec43-446b-95f9-c473d2a68286": "A8060H22",
  "a0fca570-3ed9-423a-8f6b-9b439b7bcf50": "A8060P21",
  "7d2b6d9d-d21b-4a14-a436-3569120e6d93": "A2697",
  "2975ed1d-4d8c-48a2-b670-11d70ee25dcf": "B25M8H51",
  "27dad24e-f0f5-489d-b59d-cb8dbba163e9": "A131DJ92",
  "44512915-d652-41df-8dc1-1a37cbb74128": "NANO 45W",
  "dd87e2ac-5b54-4be1-a870-f539e59968d3": "A121DGO1",
  "a8a213c9-0d8f-499c-af41-a4a80de129f3": "45w Oscuro",
  "8dacc8a1-44f7-4a6d-900c-17fa2ae12570": "A121D",
  "8f4ee625-cb3e-41f5-9489-103892a232ac": "A2147J21",
  "b7231988-e8d4-4b89-bca9-05159f4e839f": "A2692",
  "7427a745-c4f9-4504-a306-90e4c56e7580": "55136",
  "fe72f7ee-6664-4137-94f5-def7d51b6c77": "CL-6",
  "b3e86548-3971-4799-b14c-411d480f23e5": "65907",
  "1487a43b-7d96-49fe-8167-7fa1bcceb0a4": "A121DP31",
  "f90c79f6-054c-4f0c-83ce-791273c1cb5a": "95901",
  "5ac1c5fe-e642-4ce0-940e-2e83c1f816c4": "45947",
  "98c22439-b634-41ff-bed1-c527f5c99093": "15550",
  "be6bc73d-3036-4bdb-9511-54f9bf030b2c": "ADAPTADOR",
  "c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038": "MIC MINI",
  "66635954-b33d-4dda-87b6-80df62efe9bd": "OMA617",
  "66fe5b05-d108-4428-a3da-92967ed83e89": "25942",
  "8062c78f-5e2d-4024-967b-ddae7bc8ec47": "G965W BK",
  "793a3f37-f1c1-440a-be23-b0f85cf57b04": "KG933G SP",
  "61b8e255-37bb-484f-b314-67902e921742": "KG965W",
  "534ec172-6939-4193-99a7-a45278b01deb": "A1695H11",
  "da69399b-1e98-4a42-854b-2151367993f9": "CM129",
  "af0b303f-910c-4619-b809-7d983a8f685b": "20194",
  "b2cedaad-aa17-43e3-9667-2ead7af3ed23": "MD115",
  "ff25e01b-7bfc-4497-9230-fe6366027b5f": "25199",
  "418eccf0-0799-457e-bd81-58f57b6de7e4": "CM591",
  "0b5b48d9-5d59-4da8-b410-c35608e3edb7": "50283",
  "a93274ca-e3de-44be-bfe3-e1053efcf79a": "75628",
  "555bcdb3-d5b0-4b78-b052-76c1b6634997": "65655",
  "3199259e-d1a3-4421-902d-ab020d99e5ff": "WS209",
  "d85a046d-b907-44cd-96c6-c71d95bfb480": "45785",
  "b8932e6c-a67d-4469-90a3-fbbbdc53c5e8": "11202",
  "52cc861e-29cf-4940-b05f-557af92c2232": "65905",
  "ff4f585d-cccf-479b-b4f2-2781b5a394c4": "65092",
  "170011d7-41fa-4b86-a489-5e5d9a1c8991": "35501",
  "3f8f8c13-9424-4ccd-84b2-58b4f3672562": "L509",
  "6ea87305-1702-4452-8eec-6085b3ef48bb": "35513",
  "9a4bea4d-fe45-4da9-aeda-9543f01b5346": "60156",
  "53ed89eb-1060-452b-94ec-2f446ead31c4": "US135",
  "8300928e-5c90-4d5c-9970-d841706faa07": "US287",
  "9ab3e4a3-5333-495b-81f7-5ffd285a741b": "25157",
  "2668c986-34dc-4df4-9189-ffa335d9187c": "50570",
  "daf924b8-38b0-4221-a353-f11a51a21c78": "60759",
  "2f98d506-ceac-477d-933a-4add7d759e1b": "L530",
  "f713c25f-33aa-4dce-b514-65dd5dc0845e": "65866",
  "b6c24ea5-56b5-466b-961b-7101523e3f26": "US286",
  "fa999dcc-defd-4379-a1b6-1eeb72756108": "70427",
  "68e0c65a-d206-4915-8db0-83dd3ed172a2": "70643",
  "a4243bfb-928a-4b21-b206-9a1267fbb03e": "1m",
  "ce287cb5-1776-4de1-866c-28f627f91d34": "65383",
  "f8ffa888-fbf1-4cda-89aa-32c3d1a757f4": "CM381",
  "1444e0b6-8858-4155-a7d0-83988fb9e697": "40189",
  "a03f8b59-11d1-4241-9c55-d27a77aa98a4": "CM767",
  "1364bcaa-8be3-4bc3-8337-a8cada97edd0": "15512",
  "3b542586-96e2-49b3-9ac9-efcbfe0ce0b0": "50743",
  "f02b5340-3231-42ed-a806-a5db416e2be0": "65050B",
  "bf0f4744-58ba-49c9-9b11-be60a252a246": "CD319",
  "94de4476-c8a7-496f-ac14-555edafd55e8": "35316",
  "148e0567-332b-475c-b613-bc4b7cc65ea3": "40737",
  "953b9884-2124-4ec4-8209-2cf9e5b4e244": "X860",
  "745f403a-f2ae-4c44-8684-5d63b421b365": "CD244",
  "ccd279a5-5ea6-4162-bf80-68cd02283880": "65821",
  "52cf1a22-3949-47d8-9e4d-ae12c29e1f46": "X740",
  "04e97f94-4e9b-4a0e-828c-251b0eb96ce9": "25870",
  "5f6c2894-b0d3-4751-8c22-e153a4b3a85f": "25873",
  "7b08ac82-67d2-48e0-aec1-30c035a4afb0": "CD359",
  "3934beba-4ddd-4fee-bd51-363a114cdd23": "25036",
  "1d8d7320-dcbe-4a43-a5ab-e71b2a780181": "15570",
  "18967a43-2627-4776-89a3-9fbe639870c9": "35314",
  "d989d7ea-6bda-44fd-8b1b-ca6dbae890e6": "45514B",
  "0a0f5120-f25e-462f-83b5-340ee0b83aa6": "85351",
  "35452a96-f496-4724-9e43-4172c01d9fcf": "40858",
  "86ff7ce8-f538-4a16-a95b-ee648632d2ce": "CD293",
  "3738a3b3-962a-466a-acfb-a0dadd98888a": "X512",
  "89989750-eb11-46a3-a863-8ef910d20daa": "75955",
  "618e38ea-9fdb-49dd-8221-de7c6df6508d": "X100, NW120",
  "1609292c-421c-44a1-b81c-6ed8a329846f": "cm721",
  "5560da62-1124-4b5b-8d49-8d2e1b7e11df": "W709",
  "fb60c8ae-9843-4905-b6b9-c0fce6a2977c": "40707",
  "fe8fd323-f3b9-47d1-8739-d55884e592c9": "US129",
  "9e563c96-6f97-4e2c-9487-c9911d28f3fd": "US103",
  "621a820b-897e-44fc-9345-8601f8802ee6": "CM195",
  "d5ddb682-7df8-4661-8570-f159e6068624": "50985",
  "77124626-967c-48ea-82f7-3f1411191e26": "CM481",
  "4e16ea2f-1a70-4fba-915a-d04021fb2db0": "15600",
  "3f6a717d-546f-4e62-9285-113ad41cc2dc": "CM888",
  "ff7ee10b-1616-47f4-91a4-8496418dc147": "CR106",
  "77c2cb4f-53fd-405e-9cb3-73c128bd60d4": "CM304",
  "eb8543f7-13dd-4bea-8b5b-0ddccd0fe5c8": "35629",
  "414516ce-1de8-463b-8d21-b991e35c75e1": "55988",
  "f058a8ab-d068-4c34-a601-3e74d92abae6": "75982B",
  "13062d25-85fc-4d9a-b0bb-f424701e2a15": "45327",
  "e0933a65-22e2-4e63-8209-ace3e6a47f20": "45328",
  "123b6847-7ec2-414e-89d4-617bf4b73260": "55992B",
  "7e66e7f3-0b9d-4070-a011-e2067c93dfb7": "PB721",
  "0298ee11-b5f2-4be0-97f7-4983c7512b91": "35525B",
  "8c048772-8333-4be1-9325-483cb5d09db2": "55365B",
  "c76b9747-5434-47c8-91b9-4a365a603c84": "75701B",
  "4a01418f-1370-41cc-b41c-a5b1c73bfa33": "25919",
  "56988ba2-39b7-49e3-acd4-a052a1d28ff4": "PB770",
  "5423fc77-ae37-4bff-89b6-87c09553babe": "CM816",
  "e439b505-22e1-4ad8-bddf-98d7fd66a168": "75644",
  "4c1fefb0-8cea-48f7-a1d5-566ec3301bd3": "LP134",
  "eda4d119-9fc8-4df5-ac73-372e6d1d1baf": "LP845",
  "f1391ffa-bf06-460d-be37-2efa9ccd1b73": "CM570",
  "1dc3c496-f336-4dce-b491-0d3da54e297f": "15187",
  "46230ff1-f6db-4c89-8e0c-8a3960fb1ea5": "15609",
  "98243a60-e51a-4546-8fb6-f06b26293a9b": "GK-989"
});
  const HEAD = ["sku","barcode","name","stock","min","cost","price","brand","model","category","image_url","description","web_id","barcode2","barcode3","wholesale_price","live_price","live_status"];
  const DETAIL_HEAD = ["SKU ERP","Código de barras","Nombre","Marca","Modelo / SKU web","Categoría","Cantidad disponible","Stock mínimo","Costo de llegada registrado USD","Precio público USD","Precio mayorista USD","Precio anterior USD","Disponibilidad web","Visible en web","Estado de revisión","ID producto web","Fecha de actualización inventario","Código de barras 2","Código de barras 3","Precio LIVE USD","Revisión precio mayorista"];
  const text = v => String(v ?? "");
  const clean = v => text(v).trim().replace(/[\x00-\x1f\x7f]/g," ");
  function mainPhoto(p){
    const raw=text(p.image_url|| (Array.isArray(p.gallery_images)?p.gallery_images.find(Boolean):'')).trim();
    if(!raw)return '';
    try{
      const url=new URL(raw,'https://jimport-web.vercel.app/');
      return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&url.href.length<=2000?url.href:'';
    }catch{return '';}
  }
  function numberOrBlank(value, integer) {
    if(value == null || value === "" || typeof value === "boolean") return null;
    const n = Number(value);
    if(!Number.isFinite(n) || n < 0 || (integer ? !Number.isSafeInteger(n) || n > 1000000000 : Math.abs(n * 100 - Math.round(n * 100)) > 0.00001 || n > 10000000)) return null;
    return integer ? n : Math.round(n * 100) / 100;
  }
  function skuFor(product,link){
    const id=text(product.id).toLowerCase();
    if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) throw Error("Un producto no tiene un identificador web válido.");
    return clean(link?.sku)||LEGACY_SKU[id] || "JI-"+id.toUpperCase();
  }
  function prepare(products, inventory, links=[]){
    if(!Array.isArray(products)||!products.length) throw Error("No hay productos para exportar.");
    if(products.length>5000) throw Error("El ERP V11.2 admite hasta 5000 productos por archivo.");
    const index = new Map(inventory.map(i=>[text(i.product_id),i]));
    const mapped=new Map(links.map(i=>[text(i.product_id),i]));
    const seen=new Set(), invRows=[HEAD], details=[DETAIL_HEAD]; let incomplete=0, missingCost=0, hidden=0;
    for(const p of [...products].sort((a,b)=>text(a.name).localeCompare(text(b.name),"es") || text(a.id).localeCompare(text(b.id)))){
      const link=mapped.get(text(p.id)),sku=skuFor(p,link), key=sku.toLowerCase();
      if(seen.has(key)) throw Error("SKU repetido: "+sku);
      seen.add(key);
      const name=clean(p.name);
      if(!name||name.length>120) throw Error("Nombre inválido para ERP: "+name.slice(0,120));
      const item=index.get(text(p.id));
      const qty=numberOrBlank(item?.quantity,true), min=numberOrBlank(item?.min_quantity,true);
      const costRaw=numberOrBlank(item?.landed_cost,false), cost=costRaw>0?costRaw:null;
      const price=numberOrBlank(p.price,false), wholesale=numberOrBlank(p.wholesale_price,false), old=numberOrBlank(p.old_price,false);
      const live=livePricing.price(p),review=livePricing.review(p);
      let missing=[];
      if(review!=="ok")missing.push(livePricing.labels[review]);
      if(qty===null)missing.push("cantidad");
      if(min===null)missing.push("mínimo");
      if(cost===null){missing.push("costo por verificar");missingCost++;}
      if(price===null||price<=0)missing.push("precio");
      if(missing.length)incomplete++;
      if(p.active===false)hidden++;
      invRows.push([sku,clean(link?.barcode),name,qty,min,cost,price,clean(p.brand),clean(p.model),clean(p.category),mainPhoto(p),text(p.description),text(p.id),clean(link?.barcode2),clean(link?.barcode3),wholesale,live,livePricing.labels[review]]);
      details.push([sku,clean(link?.barcode),name,clean(p.brand),clean(p.model),clean(p.category),qty,min,costRaw,price,wholesale,old,clean(p.stock),p.active===false?"No":"Sí",missing.length?"Revisar: "+missing.join(", "):clean(link?.barcode)?"Listo para revisar en ERP":"Falta código de barras",text(p.id),text(item?.updated_at),clean(link?.barcode2),clean(link?.barcode3),live,livePricing.labels[review]]);
    }
    return {invRows,details,total:products.length,incomplete,missingCost,hidden};
  }
  function workbook(XLSX,result,now=new Date()){
    const w=XLSX.utils.book_new();
    function add(name,rows,widths,moneyColumns=[],textColumns=[]){
      const sheet=XLSX.utils.aoa_to_sheet(rows,{sheetStubs:false});
      sheet["!cols"]=widths.map(wch=>({wch}));
      if(rows.length>1)sheet["!autofilter"]={ref:sheet["!ref"]};
      for(let i=1;i<rows.length;i++){
        for(const c of moneyColumns){
          const cell=sheet[XLSX.utils.encode_cell({r:i,c})];
          if(cell?.t==="n")cell.z='"$"#,##0.00';
        }
        for(const c of textColumns){
          const cell=sheet[XLSX.utils.encode_cell({r:i,c})];
          if(cell?.t==="s")cell.z="@";
        }
      }
      XLSX.utils.book_append_sheet(w,sheet,name);
    }
    add("Inventario",result.invRows,[42,22,78,14,14,16,16,22,24,26,45,70,42,22,22,20,20,40],[5,6,15,16],[0,1,2,7,8,9,10,11,12,13,14,17]);
    add("Catálogo completo",result.details,[42,22,76,20,30,30,20,16,28,20,22,20,22,18,54,42,28,22,22,20,40],[8,9,10,11,19],[0,1,2,4,15,17,18,20]);
    add("Instrucciones",[
      ["JIMPORT · Exportación de catálogo para ERP V11.2"],
      ["Generado (fecha local Ecuador)",new Intl.DateTimeFormat("es-EC",{dateStyle:"short",timeStyle:"short",timeZone:"America/Guayaquil"}).format(now)],
      ["Productos (incluye ocultos)",result.total],
      ["Ocultos en tienda",result.hidden],
      ["Faltan datos por verificar",result.incomplete],
      ["Costo sin confirmar",result.missingCost],
      ["Importar","En ERP V11.2 > Importar / exportar: selecciona Desde mi web · combinar catálogo; revisa y confirma."],
      ["Código de barras","Completa o escanea en el editor del ERP. El SKU permanece estable para no duplicar los productos."],
      ["Costos","Un costo cero o ausente deja cost en blanco; el valor original aparece en Catálogo completo. Verifica antes de confirmar."],
      ["Precios","price conserva el precio público en USD. Mayorista y LIVE se incluyen como columnas informativas; el ERP V11.9 solo almacena un precio de venta. Para aplicar LIVE o mayorista, usa el botón Exportar precios al ERP y la opción Solo precios."],
      ["Existencias","stock usa cantidad registrada en inventario privado, no texto de disponibilidad. Revisa antes de contabilizar el saldo inicial."],
      ["Importaciones anteriores","La opción Desde mi web combina fichas por SKU/ID web y conserva stock, precios, costos y barras existentes. Los nuevos quedan pendientes."],
      ["Importación completa","Solo elige actualizar también cantidades, precios y costos si verificaste que el archivo web contiene valores más recientes."],
      ["Privacidad","Contiene costos y cantidades privadas. No compartas este archivo con clientes."]
    ],[33,120]);
    return w;
  }
  async function paged(client,table,columns,order){
    const all=[];
    for(let from=0;from<=5000;from+=500){
      const {data,error}=await client.from(table).select(columns).order(order,{ascending:true}).range(from,from+499);
      if(error)throw Error("No se pudo leer "+(table==="products"?"el catálogo":"el inventario privado")+": "+error.message);
      if(!Array.isArray(data))throw Error("Respuesta inesperada de inventario.");
      all.push(...data);
      if(all.length>5000)throw Error("El ERP V11.2 admite hasta 5000 productos por archivo.");
      if(data.length<500)return all;
    }
    return all;
  }
  async function fetchSnapshot(client){
    const {data,error}=await client.rpc("jimport_is_admin");
    if(error||data!==true)throw Error("Inicia sesión como administrador autorizado para exportar.");
    const [products,inventory,links]=await Promise.all([
      paged(client,"products","id,name,brand,model,category,price,wholesale_price,old_price,stock,active,image_url,gallery_images,description","id"),
      paged(client,"jimport_inventory_private","product_id,quantity,min_quantity,landed_cost,updated_at","product_id"),
      paged(client,"jimport_erp_links","product_id,sku,barcode,barcode2,barcode3","product_id")
    ]);
    // La descarga de costos se limita a RLS existente y a una sesión administrativa vigente.
    const verified=await client.rpc("jimport_is_admin");
    if(verified.error||verified.data!==true)throw Error("La sesión ha caducado. Inicia sesión nuevamente.");
    return {products,inventory,links};
  }
  async function fetchExport(client){const s=await fetchSnapshot(client);return prepare(s.products,s.inventory,s.links)}
  // Un archivo distinto para la modalidad "Solo precios" de JIMPORT ERP.
  // Su hoja Inventario solo tiene sku y price: no puede tocar stock, costos o clientes.
  function preparePriceExport(products,links=[],mode='live'){
    if(!['live','retail','wholesale'].includes(mode))throw Error('Modalidad de precio inválida.');
    if(products.length>5000)throw Error('El ERP admite hasta 5000 productos por archivo.');
    const mapped=new Map(links.map(i=>[text(i.product_id),i]));
    const seen=new Set(),rows=[],details=[],omitted=[];
    for(const p of [...products].sort((a,b)=>text(a.name).localeCompare(text(b.name),'es'))){
      const link=mapped.get(text(p.id)),sku=skuFor(p,link),key=sku.toLowerCase();
      if(seen.has(key))throw Error('SKU repetido: '+sku);
      seen.add(key);
      const retail=numberOrBlank(p.price,false),wholesale=numberOrBlank(p.wholesale_price,false),live=numberOrBlank(livePricing.price(p),false),review=livePricing.review(p);
      const value=mode==='retail'?retail:mode==='wholesale'?wholesale:live;
      const eligible=value!==null&&value>0&&(mode==='retail'||review==='ok');
      const status=eligible?'Incluido':(mode==='retail'?'Precio público faltante o inválido':livePricing.labels[review]||'Precio inválido');
      const info=[sku,clean(p.name),retail,wholesale,live,eligible?value:null,status,mainPhoto(p),text(p.id),p.active===false?'Oculto':'Publicado'];
      (eligible?details:omitted).push(info);
      if(eligible)rows.push([sku,value]);
    }
    return {rows,details,omitted,mode};
  }
  function priceWorkbook(XLSX,result){
    if(!result.rows.length)throw Error('No hay precios válidos para exportar.');
    const w=XLSX.utils.book_new();
    const detailHead=['SKU ERP','Producto','Precio público USD','Precio mayorista USD','Precio LIVE USD','Precio a importar USD','Estado','URL foto principal','ID web','Visibilidad'];
    function add(name,values,widths,money=[],textCols=[]){
      const sh=XLSX.utils.aoa_to_sheet(values,{sheetStubs:false});
      sh['!cols']=widths.map(wch=>({wch}));if(values.length>1)sh['!autofilter']={ref:sh['!ref']};
      for(let r=1;r<values.length;r++){
        for(const c of money){const cell=sh[XLSX.utils.encode_cell({r,c})];if(cell?.t==='n')cell.z='"$"#,##0.00';}
        for(const c of textCols){const cell=sh[XLSX.utils.encode_cell({r,c})];if(cell?.t==='s')cell.z='@';}
      }
      XLSX.utils.book_append_sheet(w,sh,name);
    }
    add('Inventario',[['sku','price'],...result.rows],[42,20],[1],[0]);
    add('Precios incluidos',[detailHead,...result.details],[42,70,22,22,22,22,45,70,42,18],[2,3,4,5],[0,8]);
    add('Pendientes de revisar',[detailHead,...result.omitted],[42,70,22,22,22,22,45,70,42,18],[2,3,4,5],[0,8]);
    add('Instrucciones',[
      ['JIMPORT ERP V11.9 · Solo precios'],
      ['Modalidad',result.mode.toUpperCase()],
      ['Importar','ERP > Importar / exportar > Solo precios > Vista previa > Confirmar importación.'],
      ['Precaución','Cambia el precio de venta del SKU existente. No el stock ni los costos. Nunca utilices Productos completos o actualizar cantidades.'],
      ['SKU','Si el ERP indica SKU no encontrado, importa primero el producto al catálogo y confirma su ficha, o exporta solo los SKU que ya existan.'],
      ['Revisión','Mayoristas faltantes, iguales o invertidos se omiten de LIVE y mayorista. Consulta Pendientes de revisar.'],
      ['Restaurar público','Puedes exportar la modalidad Público para restablecer los precios de venta usando Solo precios.']
    ],[30,120]);
    return w;
  }
  async function fetchPriceExport(client,ids,mode){
    const session=await client.rpc('jimport_is_admin');if(session.error||session.data!==true)throw Error('Inicia sesión como administrador autorizado.');
    const requested=new Set(ids.map(String));
    const [products,links]=await Promise.all([
      paged(client,'products','id,name,brand,price,wholesale_price,image_url,gallery_images,active','id'),
      paged(client,'jimport_erp_links','product_id,sku','product_id')
    ]);
    const verified=await client.rpc('jimport_is_admin');if(verified.error||verified.data!==true)throw Error('La sesión ha caducado.');
    const selected=products.filter(p=>requested.has(text(p.id)));
    if(selected.length!==requested.size)throw Error('Cambió el catálogo. Recalcula los productos antes de exportar.');
    return preparePriceExport(selected,links,mode);
  }
  const api={prepare,workbook,fetchExport,fetchSnapshot,skuFor,preparePriceExport,priceWorkbook,fetchPriceExport};
  if(typeof module==="object" && module.exports){module.exports=api;return;}
  root.JIMPORT_ERP_EXPORT=api;
  function bind(){
    const button=document.getElementById("exportErpCatalog"), status=document.getElementById("exportErpStatus");
    if(!button||!status)return;
    button.disabled=false;
    button.addEventListener("click",async()=>{
      if(button.disabled)return;
      button.disabled=true;
      status.textContent="Leyendo catálogo e inventario actualizado…";
      try{
        const client=root.JIMPORT_ADMIN_CLIENT;
        if(!client)throw Error("No se cargó la conexión a Supabase. Recarga el administrador.");
        if(!root.XLSX?.writeFile)throw Error("No se cargó Excel. Revisa tu conexión y vuelve a intentar.");
        const result=await fetchExport(client);
        const now=new Date();
        const date=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Guayaquil",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
        root.XLSX.writeFile(workbook(root.XLSX,result,now),"JIMPORT-Catalogo-ERP-"+date+".xlsx",{compression:true});
        status.textContent=result.total+" productos exportados ("+result.hidden+" ocultos). "+(result.incomplete?result.incomplete+" requieren revisar datos, principalmente costos. ":"")+"Importa en ERP V11.9 con Desde mi web. Incluye marca, modelo, categoría, fotos, identificadores y los tres precios como referencia.";
      }catch(e){status.textContent="No se pudo exportar: "+(e?.message||String(e));}
      finally{button.disabled=false;}
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind,{once:true});else bind();
})(typeof window!=="undefined"?window:globalThis);

