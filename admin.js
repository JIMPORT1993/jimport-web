(() => {
  const cfg=window.JIMPORT_CONFIG||{};
  const configured=cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.startsWith("PEGA_")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.startsWith("PEGA_");
  const client=configured && window.supabase?.createClient ? window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
  if(client)window.JIMPORT_ADMIN_CLIENT=client;
  const $=id=>document.getElementById(id), loginPanel=$("loginPanel"), dashboard=$("dashboard"), form=$("productForm"), message=$("adminMessage");
  let rows=[]; let privateInventory={}; let authorized=false; let onlyLowStock=false; let adminPage=1; let saleDisplayPriceMode="retail";
  const baseCategories=[...document.querySelectorAll('#pCategory option')].map(o=>o.value);
  let customCategories=[];
  const categoryStoreKey='jimport_custom_categories_v1';
  function getCustomCategories(){
    try{return JSON.parse(localStorage.getItem(categoryStoreKey)||'[]').filter(x=>typeof x==='string');}catch{return [];}
  }
  function updateCategoryChoices(){
    const select=$('pCategory');if(!select)return;
    const previous=select.value;
    const values=[...new Set([...baseCategories,...customCategories,...rows.map(p=>String(p.category||'').trim()).filter(Boolean)])];
    select.replaceChildren(...values.map(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;return o;}));
    if(values.includes(previous))select.value=previous;
    const grid=$('managedCategories');if(!grid)return;
    grid.replaceChildren();
    for(const name of values){
      const count=rows.filter(p=>String(p.category||'').toUpperCase()===name.toUpperCase()).length;
      const item=document.createElement('div');item.className='managed-taxonomy-item';
      const label=document.createElement('span');label.textContent=name+' · '+count+' producto(s)';
      item.append(label);
      if(customCategories.includes(name)){
        const button=document.createElement('button');button.type='button';button.className='button button-danger';
        button.textContent='Quitar categoría';
        button.onclick=()=>removeTaxonomy('jimport_categories',name,count);
        item.append(button);
      }else{
        const note=document.createElement('small');note.textContent='Categoría original';item.append(note);
      }
      grid.append(item);
    }
  }
  async function loadCustomCategories(){
    if(!client||!authorized)return;
    const {data,error}=await client.from('jimport_categories').select('name').order('name');
    if(error){$('categoryCreateStatus').textContent='No se pudieron cargar categorías: '+error.message;return;}
    customCategories=(data||[]).map(x=>x.name);updateCategoryChoices();
  }
  async function removeTaxonomy(table,name,count){
    if(!authorized)return;
    const label=table==='jimport_brands'?'marca':'categoría';
    if(count){note('No se puede quitar '+label+' «'+name+'»: tiene '+count+' producto(s). Primero reasígnalos a otra '+label+'.');return;}
    if(!confirm('¿Quitar '+label+' «'+name+'» de las opciones? Esta acción se guardará en Supabase.'))return;
    const {error}=await client.from(table).delete().eq('name',name);
    if(error){note('No se pudo quitar '+label+': '+error.message);return;}
    note('Se quitó la '+label+' «'+name+'».');
    if(table==='jimport_brands')await refreshBrands();else await loadCustomCategories();
  }
  $('newCategoryForm')?.addEventListener('submit',async e=>{
    e.preventDefault();if(!authorized)return;
    const status=$('categoryCreateStatus');
    const name=$('newCategoryName').value.trim().replace(/\s+/g,' ').toUpperCase();
    if(name.length<2){status.textContent='Escribe al menos 2 caracteres.';return;}
    if([...baseCategories,...customCategories,...rows.map(p=>p.category)].some(v=>String(v||'').toUpperCase()===name)){status.textContent='Esta categoría ya existe.';return;}
    const {error}=await client.from('jimport_categories').insert({name});
    if(error){status.textContent='No se pudo guardar: '+error.message;return;}
    $('newCategoryName').value='';status.textContent='Categoría guardada correctamente.';
    await loadCustomCategories();$('pCategory').value=name;
  });
  const money=n=>new Intl.NumberFormat("es-EC",{style:"currency",currency:cfg.CURRENCY||"USD"}).format(Number(n||0));
  function note(t){message.textContent=t;message.hidden=false;}
  // Los precios LIVE son derivados: nunca se reescriben los precios base.
  const liveDetails=p=>window.JIMPORT_LIVE_PRICE.details(p);
  const liveStatusLabels=window.JIMPORT_LIVE_PRICE.labels;
  const priceReview=p=>window.JIMPORT_LIVE_PRICE.review(p);
  const reviewLive=status=>status!=='ok';
  const matchesReview=(p,filter)=>!filter||filter==='all'||(filter==='review'?reviewLive(priceReview(p)):priceReview(p)===filter);
  const noWholesale=p=>p.wholesale_price==null||String(p.wholesale_price).trim()===''||!Number.isFinite(Number(p.wholesale_price))||Number(p.wholesale_price)<=0;
  function updateLiveFormPreview(){
    const output=$('pLivePrice'),hint=$('pLiveHint');
    if(!output||!hint)return;
    const price=$('pPrice').value,wholesale=$('pWholesalePrice').value;
    if(price===''){output.textContent='—';hint.textContent='Ingresa el precio público para calcular.';return;}
    const result=liveDetails({price,wholesale_price:wholesale});
    output.textContent=money(result.value);
    const review=priceReview({price,wholesale_price:wholesale});
    hint.textContent=reviewLive(review)?liveStatusLabels[review]:'Se recalcula al cambiar cualquiera de los dos precios.';
  }
  $('pPrice')?.addEventListener('input',updateLiveFormPreview);
  $('pWholesalePrice')?.addEventListener('input',updateLiveFormPreview);
  let liveCatalog=[],liveCatalogLoaded=false,liveCatalogBusy=false,liveExportBusy=false;
  function filteredLiveCatalog(){
    const search=$('livePriceSearch').value.trim().toLocaleLowerCase();
    const filter=$('livePriceFilter').value;
    const recentSince=Date.now()-7*24*60*60*1000;
    return liveCatalog.filter(p=>(filter==='recent'?Date.parse(p.created_at)>=recentSince:matchesReview(p,filter))&&(!search||[p.name,p.brand,p.model].join(' ').toLocaleLowerCase().includes(search)));
  }
  function renderLiveCatalog(){
    if(!liveCatalogLoaded||liveCatalogBusy)return;
    const shown=filteredLiveCatalog();
    $('exportFilteredErpPrices').disabled=liveExportBusy||!shown.length;
    const tbody=$('livePriceRows'),fragment=document.createDocumentFragment();
    for(const p of shown){
      const row=document.createElement('tr');
      const name=[p.name||'Producto sin nombre',p.brand,p.model].filter(Boolean).join(' · ');
      const first=document.createElement('td'),item=document.createElement('div');item.className='live-item';
      const missingPhoto=()=>{const span=document.createElement('span');span.className='live-photo-placeholder';span.textContent='Sin foto';return span;};
      const photo=p.image_url||(Array.isArray(p.gallery_images)?p.gallery_images.find(Boolean):'');
      if(photo){
        const img=document.createElement('img');img.loading='lazy';img.alt=p.name||'Producto';img.addEventListener('error',()=>img.replaceWith(missingPhoto()),{once:true});img.src=photo;item.append(img);
      }else item.append(missingPhoto());
      const title=document.createElement('span');title.textContent=name;item.append(title);first.append(item);row.append(first);
      const vals=[p.price==null?'—':money(p.price),noWholesale(p)?'Sin registrar':money(p.wholesale_price),money(p.live.value)];
      for(const value of vals){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}
      const state=document.createElement('td'),label=document.createElement('span');const review=priceReview(p);
      label.textContent=liveStatusLabels[review]+(p.active===false?' · Oculto':'');if(reviewLive(review))label.className='live-review';
      const edit=document.createElement('button');edit.type='button';edit.className='button button-outline live-edit';edit.textContent='Editar precio';edit.onclick=async()=>{
        if(!authorized)return;
        edit.disabled=true;
        try{
          const {data,error}=await client.from('products').select('*').eq('id',p.id).single();
          if(error||!data)throw error||new Error('Producto no encontrado.');
          if(!authorized)return;
          $('livePriceDialog').close();openForm(data);$('pWholesalePrice').focus();
        }catch(e){$('livePriceStatus').textContent='No se pudo abrir el producto: '+(e?.message||String(e));}
        finally{edit.disabled=false;}
      };
      state.append(label,edit);row.append(state);fragment.append(row);
    }
    if(!shown.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.textContent='No hay productos en esta selección.';tr.append(td);fragment.append(tr);}
    tbody.replaceChildren(fragment);
    const reviews=liveCatalog.filter(p=>reviewLive(priceReview(p))).length,missing=liveCatalog.filter(noWholesale).length;
    $('livePriceStatus').textContent=liveCatalog.length+' productos calculados · '+shown.length+' visibles · '+missing+' sin mayorista · '+reviews+' para revisar. Los precios originales no se modificaron.';
  }
  async function calculateLiveCatalog(){
    if(!authorized||!client||liveCatalogBusy)return;
    const dialog=$('livePriceDialog');
    if(!dialog.open)dialog.showModal();
    liveCatalogBusy=true;liveCatalogLoaded=false;
    $('refreshLivePrices').disabled=true;$('exportFilteredErpPrices').disabled=true;
    $('livePriceStatus').textContent='Consultando los precios actuales de todos los productos…';
    $('livePriceRows').replaceChildren();
    try{
      const all=[],pageSize=500;
      for(let offset=0;;offset+=pageSize){
        const {data,error}=await client.from('products').select('id,name,brand,model,price,wholesale_price,active,created_at,image_url,gallery_images').order('id',{ascending:true}).range(offset,offset+pageSize-1);
        if(error)throw error;
        if(!authorized)throw new Error('Sesión cerrada');
        const page=data||[];
        all.push(...page);
        if(page.length<pageSize)break;
      }
      liveCatalog=all.map(p=>({...p,live:liveDetails(p)})).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
      liveCatalogLoaded=true;
    }catch(e){
      $('livePriceStatus').textContent='No se pudo calcular: '+(e?.message||String(e))+'. Pulsa Recalcular todos para reintentar.';
    }finally{
      liveCatalogBusy=false;$('refreshLivePrices').disabled=false;
      if(liveCatalogLoaded)renderLiveCatalog();
    }
  }
  $('calculateAllLive')?.addEventListener('click',calculateLiveCatalog);
  $('calculateCatalogLive')?.addEventListener('click',calculateLiveCatalog);
  $('refreshLivePrices')?.addEventListener('click',calculateLiveCatalog);
  $('closeLivePrices')?.addEventListener('click',()=>$('livePriceDialog').close());
  $('livePriceSearch')?.addEventListener('input',renderLiveCatalog);
  $('livePriceFilter')?.addEventListener('change',renderLiveCatalog);
  $('exportFilteredErpPrices')?.addEventListener('click',async()=>{
    if(!authorized||!client||!liveCatalogLoaded||liveCatalogBusy||liveExportBusy)return;
    const button=$('exportFilteredErpPrices'),status=$('erpPriceExportStatus'),mode=$('erpPriceMode').value;
    const ids=filteredLiveCatalog().map(p=>String(p.id));
    if(!ids.length)return;
    liveExportBusy=true;button.disabled=true;status.textContent='Verificando precios actuales y SKU del ERP…';
    try{
      const api=window.JIMPORT_ERP_EXPORT;
      if(!api||!window.XLSX?.writeFile)throw new Error('Recarga la página; falta el módulo Excel.');
      const result=await api.fetchPriceExport(client,ids,mode);
      if(!result.rows.length)throw new Error('No hay precios válidos para la selección. Revisa los mayoristas pendientes o elige otro tipo de precio.');
      const now=new Date(),date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
      window.XLSX.writeFile(api.priceWorkbook(window.XLSX,result),'JIMPORT-ERP-Solo-Precios-'+mode.toUpperCase()+'-'+date+'.xlsx',{compression:true});
      status.textContent=result.rows.length+' precios exportados · '+result.omitted.length+' omitidos por revisar. En ERP V11.9 selecciona Solo precios y revisa la vista previa. Los SKU no existentes deben importarse primero como catálogo.';
    }catch(e){status.textContent='No se pudo exportar: '+(e?.message||String(e));}
    finally{liveExportBusy=false;button.disabled=!liveCatalogLoaded||liveCatalogBusy||!filteredLiveCatalog().length;}
  });

  function setLoggedIn(ok){loginPanel.hidden=ok;dashboard.hidden=!ok; if(ok){refresh();loadCustomCategories();refreshPromotions();refreshReviews();window.dispatchEvent(new Event("jimport-admin-ready"));}}
  if(!client){note("No se pudo iniciar Supabase. Verifica config.js y la conexión a Internet; el formulario permanece disponible.");}
  async function checkAdmin(){const {data,error}=await client.rpc('jimport_is_admin');if(error){note('No se pudo comprobar el administrador: '+error.message+'. Ejecuta ACTUALIZACION_JIMPORT_SUPABASE.sql.');return false;}if(!data){note('Este usuario no está autorizado. Añade su UUID a public.jimport_admins desde SQL Editor.');return false;}return true;}
  async function loadPrivate(){const {data,error}=await client.from('jimport_inventory_private').select('product_id,quantity,min_quantity,landed_cost');if(error){note('Inventario privado: '+error.message);return;}privateInventory=Object.fromEntries((data||[]).map(x=>[x.product_id,x]));draw();}
  function showInventory(){const arr=rows.map(p=>({...p,...(privateInventory[p.id]||{})}));const low=arr.filter(p=>privateInventory[p.id] && Number(p.quantity)<=Number(p.min_quantity));const sum=arr.reduce((a,p)=>a+Number(p.quantity||0)*Number(p.landed_cost||0),0);const el=$('inventorySummary');el.hidden=false;el.innerHTML='<span>Productos: '+arr.length+'</span><span>Capital en inventario: '+money(sum)+'</span><span>Alertas: '+low.length+'</span>';const alert=$('inventoryAlerts');alert.hidden=!low.length;alert.replaceChildren();if(low.length){const details=document.createElement('details');const title=document.createElement('summary');title.textContent='Stock bajo o agotado · '+low.length+' productos';const grid=document.createElement('div');grid.className='inventory-alert-grid';for(const p of low){const item=document.createElement('div');item.textContent=p.name+' · '+(p.quantity||0)+' unidades';grid.append(item);}details.append(title,grid);alert.append(details);}}
  async function initSession(){if(!client){setLoggedIn(false);return;}try{const {data,error}=await client.auth.getSession();if(error)note("Error de sesión: "+error.message);if(data?.session){authorized=await checkAdmin();if(authorized){setLoggedIn(true);return;}}setLoggedIn(false);}catch(err){setLoggedIn(false);note("No se pudo verificar la sesión: "+err.message);}}
  initSession();
  let blackFridayEnabled=false, liveShowDiscount=true;
  function updateCampaignLabels(){const n=$('campaignName')?.value||'Black Friday';$('campaignToggleText').textContent='Activar portada y modo '+n;$('campaignPercentText').textContent='Porcentaje '+n+' (%)';const weekly=n==='Ofertas de la Semana';$('campaignScope').disabled=weekly;$('campaignScope').closest('label').hidden=weekly;$('campaignPicker').hidden=weekly||$('campaignScope').value!=='selected';$('campaignExplanation').textContent=weekly?'Elige el precio especial de cada producto seleccionado. No se aplican porcentajes ni se cambian los precios guardados.':'La campaña utiliza el modo de precios seleccionado y la configuración de alcance existente.';$('campaignExample').hidden=weekly;$('blackFridayPercent').closest('label').hidden=weekly;}
  $('campaignName')?.addEventListener('change',updateCampaignLabels);$('blackFridayPercent')?.addEventListener('change',()=>picker('weeklyPicker',weeklyIds));

  let campaignIds=new Set(),weeklyIds=new Set(),weeklyOptions={};
  function picker(id,selected){const root=$(id);if(!root)return;root.replaceChildren();const search=document.createElement('input');search.placeholder='Buscar nombre, marca o categoría';const all=document.createElement('button');all.type='button';all.textContent='Seleccionar resultados';const clear=document.createElement('button');clear.type='button';clear.textContent='Quitar todos';const count=document.createElement('small');const list=document.createElement('div');list.className='jp-pick';const toolbar=document.createElement("div");toolbar.className="jp-picker-toolbar";search.setAttribute("aria-label","Buscar productos");toolbar.append(search,all,clear,count);root.append(toolbar,list);const filtered=()=>rows.filter(p=>p.active!==false&&[p.name,p.brand,p.category].join(' ').toLowerCase().includes(search.value.toLowerCase()));function paint(){count.textContent=selected.size+' seleccionados · '+filtered().length+' resultados';list.replaceChildren();for(const p of filtered()){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=selected.has(String(p.id));check.onchange=()=>{check.checked?selected.add(String(p.id)):selected.delete(String(p.id));count.textContent=selected.size+' seleccionados · '+filtered().length+' resultados';label.classList.toggle('is-selected',check.checked);};label.classList.toggle('is-selected',check.checked);label.append(check);if(p.image_url){const img=document.createElement('img');img.src=p.image_url;img.loading='lazy';img.alt=p.name||'Producto';label.append(img);}const name=document.createElement('span');name.textContent=p.name+' · '+(p.brand||'');label.append(name);if(id==='weeklyPicker'){const key=String(p.id),opts=weeklyOptions[key]||{};const controls=document.createElement('div');controls.className='jp-price-controls';const mode=document.createElement('select');mode.setAttribute('aria-label','Tipo de precio');for(const [v,t] of [['retail','Público'],['wholesale','Por mayor'],['live','LIVE']]){const o=document.createElement('option');o.value=v;o.textContent=t;mode.append(o);}mode.value=opts.mode||$('storeDisplayPriceMode').value;const preview=document.createElement('small');function update(){const r=Number(p.price||0),w=Number(p.wholesale_price??p.price??0),base=mode.value==='wholesale'?w:mode.value==='live'?window.JIMPORT_LIVE_PRICE.price(p):r;preview.textContent='Precio especial: '+money(base);}mode.onchange=()=>{weeklyOptions[key]={mode:mode.value};update();};controls.append(mode,preview);label.append(controls);update();}list.append(label);}}search.oninput=paint;all.onclick=()=>{filtered().forEach(p=>selected.add(String(p.id)));paint();};clear.onclick=()=>{selected.clear();paint();};paint();}
  function drawCampaignPickers(){picker('campaignPicker',campaignIds);picker('weeklyPicker',weeklyIds);$('campaignPicker').hidden=$('campaignName').value==='Ofertas de la Semana'||$('campaignScope').value!=='selected';}
  $('campaignScope').onchange=()=>{$('campaignPicker').hidden=$('campaignName').value==='Ofertas de la Semana'||$('campaignScope').value!=='selected';};
  async function loadStorePriceMode(){if(!client)return;const {data,error}=await client.from('jimport_store_settings').select('*').eq('id','main').maybeSingle();if(error){console.warn('No se pudo leer la configuración global de precios:',error.message);return;}if($('campaignName')){$('campaignName').value=data?.campaign_name||'Black Friday';if(!$('campaignName').value)$('campaignName').value='Black Friday';updateCampaignLabels();}campaignIds=new Set((data?.campaign_product_ids||[]).map(String));weeklyIds=new Set((data?.weekly_product_ids||[]).map(String));weeklyOptions=data?.weekly_product_options||{};$('campaignScope').value=data?.campaign_scope||'all';$('campaignEnd').value=data?.campaign_end_at?new Date(new Date(data.campaign_end_at).getTime()-new Date(data.campaign_end_at).getTimezoneOffset()*60000).toISOString().slice(0,16):'';saleDisplayPriceMode=data?.display_price_mode||'retail';blackFridayEnabled=data?.black_friday_enabled===true;liveShowDiscount=data?.live_show_discount!==false;if($('blackFridayPercent'))$('blackFridayPercent').value=String(data?.black_friday_percent??6);if($('storeDisplayPriceMode'))$('storeDisplayPriceMode').value=saleDisplayPriceMode;if($('blackFridayEnabled'))$('blackFridayEnabled').checked=blackFridayEnabled;if($('liveShowDiscount'))$('liveShowDiscount').checked=liveShowDiscount;}
  $('saveStorePriceMode')?.addEventListener('click',async()=>{if(!authorized||!client)return;const mode=$('storeDisplayPriceMode').value;const bf=$('blackFridayEnabled')?.checked===true;if(bf&&$('campaignName').value==='Ofertas de la Semana'&&(!weeklyIds.size||($('campaignEnd').value&&new Date($('campaignEnd').value).getTime()<=Date.now()))){$('storePriceModeStatus').textContent=!weeklyIds.size?'Selecciona al menos un producto de Ofertas de la Semana.':'La fecha de finalización ya pasó. Elige una fecha futura o deja el campo vacío.';return;}const bfPercent=Math.max(0,Math.min(100,Math.round(Number($('blackFridayPercent')?.value??6))));const showLiveDiscount=$('liveShowDiscount')?.checked!==false;if($('blackFridayPercent'))$('blackFridayPercent').value=String(bfPercent);const status=$('storePriceModeStatus');status.textContent='Guardando…';const {error}=await client.from('jimport_store_settings').upsert({id:'main',display_price_mode:mode,black_friday_enabled:bf,campaign_scope:$('campaignScope').value,campaign_product_ids:[...campaignIds],weekly_product_ids:[...weeklyIds],weekly_product_options:Object.fromEntries([...weeklyIds].map(id=>[id,weeklyOptions[id]||{mode:$('storeDisplayPriceMode').value,percent:null}])),campaign_end_at:$('campaignEnd').value?new Date($('campaignEnd').value).toISOString():null,campaign_name:$('campaignName')?.value||'Black Friday',black_friday_percent:bfPercent,live_show_discount:showLiveDiscount,updated_at:new Date().toISOString()},{onConflict:'id'});if(error){status.textContent='No se pudo guardar: '+error.message+'. Ejecuta el SQL de actualización incluido en el ZIP.';return;}saleDisplayPriceMode=mode;blackFridayEnabled=bf;liveShowDiscount=showLiveDiscount;status.textContent='Configuración guardada. '+(mode==='live'?'Precio LIVE ACTIVADO. ':mode==='wholesale'?'Precios al por mayor. ':'Precios al público. ')+(showLiveDiscount?'Porcentaje LIVE visible. ':'Porcentaje LIVE oculto. ')+(bf?($('campaignName')?.value||'Black Friday')+' ACTIVADO sobre el precio '+(mode==='retail'?'público':mode==='wholesale'?'mayorista':'LIVE')+'. Los precios originales no se modifican.':'Campaña desactivada.');populateSaleProducts();renderSaleSummary();});
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!client){note("No se cargó Supabase. Revisa config.js y tu conexión a Internet.");return;}const {error}=await client.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error){note("No se pudo iniciar sesión: revisa correo y contraseña.");return;}authorized=await checkAdmin();if(!authorized){await client.auth.signOut();return;}note("Sesión iniciada.");setLoggedIn(true);});
  $("logout").addEventListener("click",async()=>{await client.auth.signOut();authorized=false;setLoggedIn(false);form.hidden=true;note("Sesión cerrada.");});
  $("newProduct").addEventListener("click",()=>openForm());
  $("cancelForm").addEventListener("click",()=>form.hidden=true);
  async function refresh(){await loadStorePriceMode();const all=[],pageSize=500;for(let offset=0;;offset+=pageSize){const {data,error}=await client.from("products").select("*").order("created_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+pageSize-1);if(error){note("Error al cargar productos. Revisa que hayas ejecutado schema.sql en Supabase.");return;}const page=data||[];all.push(...page);if(page.length<pageSize)break;}rows=all;drawCampaignPickers();await loadPrivate();updateAdminFilters();draw();populatePromoProducts();populateSaleProducts();await loadSaleCombos();await refreshBrands();updateCategoryChoices();}

  let extraBrands=[];
  async function refreshBrands(){
    if(!client||!authorized)return;
    const {data,error}=await client.from('jimport_brands').select('name').order('name');
    if(!error)extraBrands=(data||[]).map(x=>x.name);
    const normalize=v=>String(v||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
    const groups=new Map();
    for(const name of [...rows.map(x=>x.brand).filter(Boolean),...extraBrands]){
      const key=normalize(name);if(!key)continue;
      if(!groups.has(key))groups.set(key,{name:String(name).trim().toLocaleUpperCase('es'),rawNames:new Set(),registered:[]});
      groups.get(key).rawNames.add(String(name).trim());
    }
    for(const name of extraBrands){const group=groups.get(normalize(name));if(group)group.registered.push(name);}
    const all=[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'));
    $('knownBrands').replaceChildren(...all.map(g=>{const el=document.createElement('option');el.value=g.name;return el;}));
    const list=$('brandsList');list.replaceChildren();
    for(const group of all){
      const count=rows.filter(p=>normalize(p.brand)===normalize(group.name)).length;
      const item=document.createElement('div');item.className='managed-taxonomy-item';
      const label=document.createElement('span');label.textContent=group.name+' · '+count+' producto(s)';item.append(label);
      if(group.rawNames.size>1){const detail=document.createElement('small');detail.textContent='Variantes detectadas: '+[...group.rawNames].join(' / ');item.append(detail);}
      if(group.registered.length){
        const button=document.createElement('button');button.type='button';button.className='button button-danger';button.textContent='Quitar marca';
        button.onclick=()=>removeTaxonomy('jimport_brands',group.registered[0],count);item.append(button);
      }else{
        const note=document.createElement('small');note.textContent=count?'Marca presente en productos (sin registro independiente)':'Marca sin registro';item.append(note);
      }
      list.append(item);
    }
    if(error)$('brandCreateStatus').textContent='No se pudieron cargar marcas de la tabla: '+error.message+'; se muestran las utilizadas por los productos.';
  }
  $('newBrandForm')?.addEventListener('submit',async e=>{
    e.preventDefault();if(!authorized)return;
    const name=$('newBrandName').value.trim().replace(/\s+/g,' ').toUpperCase();
    if(name.length<2)return;
    if([...rows.map(x=>x.brand),...extraBrands].some(v=>String(v).toUpperCase()===name)){$('brandCreateStatus').textContent='Esta marca ya existe.';return;}
    const {error}=await client.from('jimport_brands').insert({name});
    if(error){$('brandCreateStatus').textContent='No se pudo guardar: '+error.message;return;}
    $('brandCreateStatus').textContent='✓ Marca guardada en Supabase.';
    $('newBrandName').value='';$('pBrand').value=name;await refreshBrands();
  });
  // Auditoría privada de posibles duplicados: lectura solamente.
  const normalizeDuplicate=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  function duplicateGroups(items){
    const parent=items.map((_,i)=>i);
    const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
    const union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
    const keys=new Map();
    items.forEach((p,i)=>{
      const brand=normalizeDuplicate(p.brand),name=normalizeDuplicate(p.name),model=normalizeDuplicate(p.model);
      if(!brand)return;
      for(const key of [name&&brand+'|nombre|'+name,model&&brand+'|modelo|'+model].filter(Boolean)){
        if(keys.has(key))union(i,keys.get(key));else keys.set(key,i);
      }
    });
    const groups=new Map();items.forEach((p,i)=>{const root=find(i);const g=groups.get(root)||[];g.push(p);groups.set(root,g);});
    return [...groups.values()].filter(g=>g.length>1).sort((a,b)=>b.length-a.length);
  }
  async function toggleCatalogVisibility(p, button){
    if(!authorized||!client)return;
    const next=p.active===false;
    button.disabled=true;button.textContent='Guardando…';
    const {data,error}=await client.from('products').update({active:next}).eq('id',p.id).select('id,active').single();
    if(error){note('No se pudo cambiar la visibilidad: '+error.message);button.disabled=false;button.textContent='Reintentar';return;}
    p.active=data.active;
    note((next?'Producto visible':'Producto oculto')+' en el catálogo: '+p.name);
    draw();auditDuplicates();
  }
  function auditDuplicates(){
    const output=$('duplicateReport');if(!output)return;
    if(!authorized){output.textContent='Debes iniciar sesión como administrador.';return;}
    const groups=duplicateGroups(rows);
    output.replaceChildren();
    const summary=document.createElement('p');summary.textContent=groups.length?`Se encontraron ${groups.length} grupos de posibles duplicados (${groups.reduce((n,g)=>n+g.length,0)} registros). Revisa cada caso antes de eliminar.`:`No se encontraron coincidencias exactas por marca y modelo o nombre entre ${rows.length} registros. Pueden existir variantes con nombres distintos.`;output.append(summary);
    for(const group of groups){
      const section=document.createElement('div');section.className='duplicate-audit-group';
      const heading=document.createElement('h3');heading.textContent=group[0].name+' · '+group.length+' registros';section.append(heading);
      for(const p of group){
        const inv=privateInventory[p.id];const row=document.createElement('div');row.className='duplicate-audit-item';
        const info=document.createElement('span');info.textContent=`${p.brand||'Sin marca'} · Modelo: ${p.model||'—'} · Estado: ${p.stock||'—'} · Unidades: ${inv?.quantity??'sin registro'} · ${p.active?'Visible':'Oculto'} · ID: ${p.id}`;
        const edit=document.createElement('button');edit.type='button';edit.className='button button-outline';edit.textContent='Revisar / editar';edit.addEventListener('click',()=>openForm(p));
        const del=document.createElement('button');
        del.type='button';del.className='button button-danger';del.textContent='Eliminar este registro';
        del.addEventListener('click',async()=>{
          if(!authorized||!client)return;
          const sameGroup=duplicateGroups(rows).find(g=>g.some(x=>String(x.id)===String(p.id)));
          if(!sameGroup||sameGroup.length<2){note('Este producto ya no pertenece a un grupo duplicado.');auditDuplicates();return;}
          const ok=confirm(`¿Eliminar permanentemente este registro de Supabase?\\n\\n${p.name}\\nMarca: ${p.brand||'—'}\\nModelo: ${p.model||'—'}\\nUnidades: ${privateInventory[p.id]?.quantity??'sin registro'}\\nID: ${p.id}\\n\\nLos otros registros se conservarán. Esta acción no se puede deshacer.`);
          if(!ok)return;
          del.disabled=true;del.textContent='Eliminando…';
          const {error}=await client.from('products').delete().eq('id',p.id);
          if(error){note('No se pudo eliminar: '+error.message);del.disabled=false;del.textContent='Eliminar este registro';return;}
          note('Registro eliminado correctamente.');await refresh();auditDuplicates();
        });
        const visibility=document.createElement('button');visibility.type='button';
        visibility.className='button button-outline';visibility.textContent=p.active===false?'Mostrar en catálogo':'Ocultar del catálogo';
        visibility.addEventListener('click',()=>toggleCatalogVisibility(p,visibility));
        row.append(info,edit,visibility,del);section.append(row);
      }output.append(section);
    }
  }
  $('auditDuplicates')?.addEventListener('click',auditDuplicates);
  function updateAdminFilters(){
    for(const [id,key] of [['adminCategory','category'],['adminBrand','brand']]){
      const sel=$(id),current=sel.value;
      const values=[...new Set(rows.map(p=>String(p[key]|| (key==='category'?'VARIOS':'SIN MARCA')).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
      sel.innerHTML='<option value="">'+(key==='category'?'Todas las categorías':'Todas las marcas')+'</option>'+values.map(v=>'<option value="'+safe(v)+'">'+safe(v)+'</option>').join('');
      sel.value=values.includes(current)?current:'';
    }
  }
  for(const id of ['adminSearch','adminCategory','adminBrand','adminPageSize','adminStockFilter','adminImageFilter','adminWholesaleFilter','adminPriceMin','adminPriceMax','adminSort']) $(id)?.addEventListener(['adminSearch','adminPriceMin','adminPriceMax'].includes(id)?'input':'change',()=>{adminPage=1;draw();});
  $('adminClearFilters').addEventListener('click',()=>{$('adminSearch').value='';$('adminCategory').value='';$('adminBrand').value='';$('adminPageSize').value='12';if($('adminStockFilter'))$('adminStockFilter').value='';if($('adminImageFilter'))$('adminImageFilter').value='';if($('adminWholesaleFilter'))$('adminWholesaleFilter').value='';if($('adminPriceMin'))$('adminPriceMin').value='';if($('adminPriceMax'))$('adminPriceMax').value='';if($('adminSort'))$('adminSort').value='newest';onlyLowStock=false;$('filterLowStock').textContent='🔴 Ver solo stock bajo';$('filterLowStock').setAttribute('aria-pressed','false');adminPage=1;draw();});
  $('onlyMissingWholesale')?.addEventListener('click',()=>{
    const filter=$('adminWholesaleFilter');if(!filter)return;
    filter.value=filter.value==='missing_wholesale'?'':'missing_wholesale';adminPage=1;draw();
  });
  async function saveQuickAvailability(id,button){
    if(!authorized||!client)return;
    const product=rows.find(p=>String(p.id)===String(id));
    const select=document.querySelector(`.availability-select[data-id="${CSS.escape(String(id))}"]`);
    const feedback=document.querySelector(`.availability-feedback[data-feedback="${CSS.escape(String(id))}"]`);
    if(!product||!select)return;
    const next=select.value;
    button.disabled=true;button.textContent='Guardando…';
    if(feedback)feedback.textContent='';
    try{
      const {data,error}=await client.from('products').update({stock:next}).eq('id',id).select('*').single();
      if(error)throw error;
      Object.assign(product,data||{stock:next});
      if(feedback)feedback.textContent='✓ Guardado';
      note('Disponibilidad actualizada: '+product.name+' · '+next+'. La cantidad del inventario no se modificó.');
      draw();
    }catch(err){
      console.error('No se pudo guardar la disponibilidad:',err);
      if(feedback)feedback.textContent='No se pudo guardar';
      note('No se pudo guardar el estado de disponibilidad: '+(err?.message||String(err)));
      button.disabled=false;button.textContent='Reintentar';
    }
  }
  function optimizeName(v){return window.JIMPORT_SMART_SEARCH.formatName(v);}
  const nameTools=document.createElement('details');
  nameTools.style.cssText='padding:14px;margin:12px 0;background:#f5f8fc;color:#17243a;border:1px solid #94a3b8;border-radius:12px';
  nameTools.innerHTML='<summary><b>Optimizar nombres del catálogo</b></summary><p>Corrige unidades y marcas sin cambiar precios ni inventario.</p><button type="button" class="button" data-preview>Analizar nombres</button> <button type="button" class="button" data-apply disabled>Guardar correcciones</button><p data-status role="status"></p><div data-list style="max-height:320px;overflow:auto"></div>';
  $('adminProducts').before(nameTools);
  let nameChanges=[];
  const previewNames=()=>{if(!authorized)return;nameChanges=rows.map(p=>({id:p.id,old:p.name,next:optimizeName(p.name)})).filter(p=>p.old&&p.next!==p.old);const list=nameTools.querySelector('[data-list]');list.replaceChildren();for(const p of nameChanges){const line=document.createElement('p');line.textContent=p.old+' → '+p.next;list.append(line);}nameTools.querySelector('[data-status]').textContent=nameChanges.length+' nombres por corregir';nameTools.querySelector('[data-apply]').disabled=!nameChanges.length;};
  nameTools.querySelector('[data-preview]').onclick=previewNames;
  nameTools.querySelector('[data-apply]').onclick=async()=>{if(!authorized||!nameChanges.length||!confirm('¿Guardar los '+nameChanges.length+' cambios de nombre mostrados?'))return;const b=nameTools.querySelector('[data-apply]'),v=nameTools.querySelector('[data-preview]'),status=nameTools.querySelector('[data-status]');b.disabled=v.disabled=true;let ok=0,fail=0;try{for(const p of nameChanges){try{const {data,error}=await client.from('products').update({name:p.next}).eq('id',p.id).eq('name',p.old).select('id').maybeSingle();if(error||!data)fail++;else ok++;}catch{fail++;}status.textContent='Guardados: '+ok+' · No guardados: '+fail;}await refresh();previewNames();status.textContent='Guardados: '+ok+' · No guardados: '+fail+' · Revisa los pendientes.';}finally{v.disabled=false;b.disabled=!nameChanges.length;}};
  function draw(){
    const el=$('adminProducts');
    const query=$('adminSearch').value.trim().toLocaleLowerCase('es');
    const category=$('adminCategory').value,brand=$('adminBrand').value;
    const stockFilter=$('adminStockFilter')?.value||'',imageFilter=$('adminImageFilter')?.value||'',wholesaleFilter=$('adminWholesaleFilter')?.value||'';
    const missingCount=rows.filter(noWholesale).length;
    $('onlyMissingWholesale').textContent=wholesaleFilter==='missing_wholesale'?'Mostrar todos los precios':'Sin precio mayorista ('+missingCount+')';
    $('onlyMissingWholesale').setAttribute('aria-pressed',String(wholesaleFilter==='missing_wholesale'));
    const minRaw=$('adminPriceMin')?.value??'',maxRaw=$('adminPriceMax')?.value??'';
    const minPrice=minRaw===''?null:Number(minRaw),maxPrice=maxRaw===''?null:Number(maxRaw);
    const stockOf=p=>privateInventory[p.id]?.quantity==null?null:Number(privateInventory[p.id].quantity);
    let visible=rows.filter(p=>{
      const inv=privateInventory[p.id],qty=stockOf(p),minimum=Number(inv?.min_quantity??0),price=Number(p.price||0);
      const low=qty!==null&&qty<=minimum;
      return (!onlyLowStock||low)&&(!category||(p.category||'VARIOS')===category)&&(!brand||(p.brand||'SIN MARCA')===brand)&&
        (!query||window.JIMPORT_SMART_SEARCH.score(p,query)>0)&&
        (!stockFilter||(stockFilter==='untracked'?qty===null:stockFilter==='out'?qty===0:stockFilter==='low'?low:stockFilter==='available'?qty!==null&&qty>0:true))&&
        (!imageFilter||(imageFilter==='yes'?!!p.image_url:!p.image_url))&&
        matchesReview(p,wholesaleFilter)&&
        (minPrice===null||price>=minPrice)&&(maxPrice===null||price<=maxPrice);
    });
    const sort=$('adminSort')?.value||'newest';
    visible.sort((a,b)=>sort==='name'?String(a.name||'').localeCompare(String(b.name||''),'es'):sort==='price-asc'?Number(a.price||0)-Number(b.price||0):sort==='price-desc'?Number(b.price||0)-Number(a.price||0):sort==='stock-asc'?(stockOf(a)??-1)-(stockOf(b)??-1):new Date(b.created_at||0)-new Date(a.created_at||0));
    const size=Number($('adminPageSize').value)||12,pages=Math.max(1,Math.ceil(visible.length/size));adminPage=Math.min(adminPage,pages);
    $('adminResultCount').textContent=visible.length+' de '+rows.length+' productos · '+(visible.filter(p=>p.image_url).length)+' con fotografía · '+missingCount+' sin mayorista';
    const pagination=$('adminPagination');pagination.innerHTML='<button type="button" id="adminPrev" '+(adminPage===1?'disabled':'')+'>← Anterior</button><span>Página '+adminPage+' de '+pages+'</span><button type="button" id="adminNext" '+(adminPage===pages?'disabled':'')+'>Siguiente →</button>';
    $('adminPrev').onclick=()=>{adminPage--;draw();};$('adminNext').onclick=()=>{adminPage++;draw();};
    const pageRows=visible.slice((adminPage-1)*size,adminPage*size);
    if(!visible.length){el.innerHTML='<div class="empty">'+(rows.length?'No se encontraron productos con estos filtros. Prueba otra búsqueda o limpia los filtros.':'Aún no hay productos. Pulsa “Añadir producto”.')+'</div>';showInventory();return;}
    el.innerHTML=pageRows.map(p=>{
      const inv=privateInventory[p.id],qty=inv?.quantity,minimum=inv?.min_quantity;
      const low=inv&&Number(qty)<=Number(minimum),empty=inv&&Number(qty)===0;
      const tag=!inv?'Inventario sin registrar':empty?'AGOTADO · 0 unidades':low?'STOCK BAJO · '+qty+' unidades':'EN STOCK · '+qty+' unidades';
      const availability=['En stock','Producto llegando','Bajo pedido','Agotado'];
      const currentAvailability=availability.includes(p.stock)?p.stock:'En stock';
      const price=money(p.price),wholesale=noWholesale(p)?'Sin registrar':money(p.wholesale_price),review=priceReview(p);
      const margin=Number(p.price||0)-Number(inv?.landed_cost||0);
      const mainPhoto=p.image_url||(Array.isArray(p.gallery_images)?p.gallery_images.find(Boolean):'');
      return `<article class="jp-admin-product-card ${low?'is-low-stock':''} ${empty?'is-out-stock':''}">
        <div class="jp-admin-product-photo">${mainPhoto?`<img src="${safe(mainPhoto)}" alt="${safe(p.name||'Producto')}" loading="lazy">`:'<span>📦<small>Sin fotografía</small></span>'}<span class="jp-admin-visibility ${p.active===false?'is-hidden':'is-visible'}">${p.active===false?'Oculto':'Publicado'}</span></div>
        <div class="jp-admin-product-content"><div class="jp-admin-product-meta"><span>${safe(p.brand||'SIN MARCA')}</span><span>${safe(p.category||'VARIOS')}</span></div>
        <h3>${safe(p.name||'Producto sin nombre')}</h3><p class="jp-admin-model">Modelo / SKU: ${safe(p.model||'No registrado')}</p>
        <div class="jp-admin-price-grid"><div><small>Precio público</small><b>${price}</b></div><div><small>Mayorista</small><b>${wholesale}</b></div><div><small>Precio LIVE</small><b>${money(window.JIMPORT_LIVE_PRICE.price(p))}</b></div><div><small>Costo llegada</small><b>${money(inv?.landed_cost||0)}</b></div><div><small>Margen bruto estimado</small><b>${money(margin)}</b></div></div>
        ${reviewLive(review)?`<p class="jp-price-review">${safe(liveStatusLabels[review])}</p>`:''}
        <div class="jp-admin-stock-line"><span class="jp-admin-stock-pill ${low?'critical':!inv?'unknown':''}">${tag}</span><small>Mínimo: ${minimum??'—'}</small></div>
        <div class="jp-admin-availability"><label for="availability-${safe(p.id)}">Disponibilidad en tienda</label><select id="availability-${safe(p.id)}" class="availability-select" data-id="${safe(p.id)}">${availability.map(v=>`<option value="${safe(v)}" ${v===currentAvailability?'selected':''}>${safe(v)}</option>`).join('')}</select><button type="button" class="button button-outline save-availability" data-id="${safe(p.id)}">Guardar estado</button><small class="availability-feedback" data-feedback="${safe(p.id)}" aria-live="polite"></small></div>
        <div class="jp-admin-product-actions"><button class="button edit" data-id="${safe(p.id)}" type="button">Editar producto</button><button class="button button-outline visibility" data-id="${safe(p.id)}" type="button">${p.active===false?'Publicar':'Ocultar'}</button><button class="button button-danger delete" data-id="${safe(p.id)}" type="button">Eliminar</button></div></div></article>`;
    }).join('');showInventory();
    el.querySelectorAll('.visibility').forEach(b=>b.onclick=()=>{const p=rows.find(p=>String(p.id)===b.dataset.id);if(p)toggleCatalogVisibility(p,b);});
    el.querySelectorAll('.save-availability').forEach(b=>b.onclick=()=>saveQuickAvailability(b.dataset.id,b));
    el.querySelectorAll('.edit').forEach(b=>b.onclick=()=>{const product=rows.find(p=>String(p.id)===String(b.dataset.id));if(product)openForm(product);else note('No se encontró el producto seleccionado. Actualiza el catálogo e inténtalo nuevamente.');});
    el.querySelectorAll('.delete').forEach(b=>b.onclick=()=>remove(b.dataset.id));
  }
  $('setAllMinimumOne').addEventListener('click',async()=>{
    if(!authorized||!client)return;
    if(!confirm('¿Establecer el stock mínimo de alerta en 1 para TODOS los productos? No se modificarán las cantidades disponibles.'))return;
    const button=$('setAllMinimumOne');button.disabled=true;
    try{
      const ids=rows.map(p=>p.id);
      let updated=0;
      for(let i=0;i<ids.length;i+=100){
        const chunk=ids.slice(i,i+100);
        const existing=chunk.filter(id=>privateInventory[id]);
        const missing=chunk.filter(id=>!privateInventory[id]);
        if(existing.length){const {error}=await client.from('jimport_inventory_private').update({min_quantity:1}).in('product_id',existing);if(error)throw error;updated+=existing.length;}
        if(missing.length){const {error}=await client.from('jimport_inventory_private').upsert(missing.map(id=>({product_id:id,quantity:0,min_quantity:1,landed_cost:0})),{onConflict:'product_id'});if(error)throw error;updated+=missing.length;}
      }
      await loadPrivate();note('Stock mínimo de alerta establecido en 1 para '+updated+' productos. Las cantidades existentes no cambiaron.');
    }catch(err){note('No se pudo completar la actualización: '+err.message+'; revisa los permisos de inventario.');await loadPrivate();}
    finally{button.disabled=false;}
  });
  $('filterLowStock').addEventListener('click',()=>{onlyLowStock=!onlyLowStock;$('filterLowStock').textContent=onlyLowStock?'Mostrar todos los productos':'🔴 Ver solo stock bajo';$('filterLowStock').setAttribute('aria-pressed',String(onlyLowStock));draw();});
  function openForm(p=null){$("formTitle").textContent=p?"Editar producto":"Nuevo producto";$("productId").value=p?.id||"";$("pName").value=p?.name||"";$("pBrand").value=p?.brand||"";$("pModel").value=p?.model||"";$("pPrice").value=p?.price??"";$("pWholesalePrice").value=p?.wholesale_price??"";updateLiveFormPreview();$("pStock").value=p?.stock||"En stock";$("pQuantity").value=privateInventory[p?.id]?.quantity??0;$("pMinimum").value=privateInventory[p?.id]?.min_quantity??1;$("pCost").value=privateInventory[p?.id]?.landed_cost??0;$("pCategory").value=p?.category||"VARIOS";$("pImage").value=p?.image_url||"";if($("pGalleryImages"))$("pGalleryImages").value=Array.isArray(p?.gallery_images)?p.gallery_images.join("\n"):"";$("pDescription").value=p?.description||"";window.JPVisualEditor?.load(p);updateCategoryChoices();form.hidden=false;window.JIMPORT_ERP_BARCODES?.openForm(p);const section=form.closest("details.compact-admin-section");if(section)section.open=true;form.scrollIntoView({behavior:"smooth",block:"start"});}
  // Puente público para que SMART CATALOG MATCH abra el editor real del producto.
  window.JIMPORT_UPDATE_PHOTOS=(id,photos)=>{const p=rows.find(x=>String(x.id)===String(id));if(!p||!authorized)return;p.image_url=photos[0];p.gallery_images=photos.slice(1);if($("productId").value===String(id)){ $("pImage").value=p.image_url;if($("pGalleryImages"))$("pGalleryImages").value=p.gallery_images.join("\n");}draw();};
  window.JIMPORT_GET_PRODUCTS=()=>rows.map(p=>({...p,id:p.id??p.product_id??p.productId??p.uuid??p.ID??null}));
  window.JIMPORT_OPEN_PRODUCT=(id)=>{
    const product=rows.find(p=>String(p.id)===String(id));
    if(!product||!authorized)return false;
    openForm(product);
    return String($("productId").value)===String(product.id)&&!form.hidden;
  };
  let autosaving=false;
  const autoStatus=$('autosaveStatus');
  const diagnosticPanel=$('saveDiagnostic');
  const diagnosticText=$('saveDiagnosticText');
  function showSaveDiagnostic({stage,operation,id,error,payload,extra}){
    const report={
      fecha_hora:new Date().toISOString(),
      etapa:stage,
      operacion:operation,
      tabla:stage==='inventario'?'jimport_inventory_private':'products',
      producto_id:id||null,
      error:{
        message:error?.message||String(error||'Error desconocido'),
        code:error?.code||null,
        details:error?.details||null,
        hint:error?.hint||null,
        status:error?.status||error?.statusCode||null
      },
      campos_enviados:payload?Object.keys(payload):[],
      ...(extra?{contexto:extra}:{})
    };
    const raw=JSON.stringify(report,null,2);
    if(diagnosticText)diagnosticText.textContent=raw;
    if(diagnosticPanel)diagnosticPanel.hidden=false;
    console.error('Diagnóstico de guardado JIMPORT:',report);
    return raw;
  }
  $('copySaveDiagnostic')?.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(diagnosticText?.textContent||'');$('copySaveDiagnostic').textContent='Copiado';}
    catch(_){note('No se pudo copiar automáticamente. Selecciona el texto del diagnóstico y cópialo manualmente.');}
  });
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(!client){note("Supabase no está configurado. Revisa config.js.");autoStatus.textContent="Error: Supabase no está configurado.";return;}
    const id=$("productId").value.trim();
    if(autosaving)return;
    const submitButton=form.querySelector('button[type="submit"]');
    autosaving=true;
    if(submitButton){submitButton.disabled=true;submitButton.textContent='Guardando…';}
    if(diagnosticPanel)diagnosticPanel.hidden=true;
    autoStatus.textContent='Guardando cambios en Supabase…';
    const publicPrice=Number($("pPrice").value);
    const wholesaleInput=$("pWholesalePrice").value.trim();
    const item={
      name:optimizeName($("pName").value),
      brand:$("pBrand").value.trim(),
      model:$("pModel").value.trim()||null,
      price:publicPrice,
      wholesale_price:wholesaleInput===""?null:Number(wholesaleInput),
      stock:$("pStock").value,
      category:$("pCategory").value,
      image_url:$("pImage").value.trim()||null,
      gallery_images:$("pGalleryImages")?$("pGalleryImages").value.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^https:\/\//i.test(x)).slice(0,11):[],
      description:$("pDescription").value.trim()||null,
      detail_blocks:window.JPVisualEditor?.value()??null,
      active:id?(rows.find(p=>String(p.id)===String(id))?.active!==false):true
    };
    if(!Number.isFinite(publicPrice)||publicPrice<0||(item.wholesale_price!==null&&(!Number.isFinite(item.wholesale_price)||item.wholesale_price<0))){
      autoStatus.textContent='Error de validación: revisa los precios ingresados.';
      note('No se guardó: los precios deben ser números iguales o mayores que cero.');
      autosaving=false;
      if(submitButton){submitButton.disabled=false;submitButton.textContent='Guardar producto';}
      return;
    }
    if(!id)item.old_price=null;
    const operation=id?'UPDATE':'INSERT';
    const save=payload=>id
      ?client.from("products").update(payload).eq("id",id).select("id,name,price,wholesale_price,stock,category,active").maybeSingle()
      :client.from("products").insert(payload).select("id,name,price,wholesale_price,stock,category,active").single();
    try {
      const barcodeRequest=await window.JIMPORT_ERP_BARCODES?.beforeSave(id);
      let result=await save(item);
      if(result.error && /gallery_images/i.test(result.error.message||'')) {
        const legacyGallery={...item}; delete legacyGallery.gallery_images;
        result=await save(legacyGallery);
        if(!result.error&&result.data)note('Producto guardado, pero las fotos adicionales no se almacenaron porque falta la columna gallery_images. Ejecuta JIMPORT_GALERIA_MIGRACION_SEGURA.sql en Supabase.');
      }
      if(result.error && /column .*category.* does not exist|could not find the .*category.* column/i.test(result.error.message||"")) {
        const legacyItem={...item}; delete legacyItem.category;
        result=await save(legacyItem);
        if(!result.error && result.data){
          autoStatus.textContent='Producto guardado, pero falta la columna categoría en Supabase.';
          note("El producto se guardó sin categoría. Ejecuta la migración de categoría en Supabase.");
          await refresh();return;
        }
      }
      if(result.error){
        showSaveDiagnostic({stage:'producto',operation,id,error:result.error,payload:item,extra:'Supabase rechazó la escritura en public.products.'});
        throw new Error([result.error.message,result.error.details,result.error.hint].filter(Boolean).join(' — ')||result.error.code||'Error de Supabase');
      }
      if(!result.data?.id){
        const error={message:id?'La actualización no devolvió ninguna fila. Posible ID inexistente o política RLS que bloquea UPDATE.':'Supabase no devolvió el identificador del producto creado.',code:'NO_ROW_RETURNED'};
        showSaveDiagnostic({stage:'producto',operation,id,error,payload:item,extra:'La petición no produjo una fila confirmada. Revisa que el usuario sea administrador y que exista una política UPDATE/INSERT para public.products.'});
        throw new Error(error.message);
      }
      const savedProductId=result.data.id;
      // Preserve the new ID even if a later step fails, so retry cannot create a duplicate.
      $("productId").value=savedProductId;
      const inventory={
        product_id:savedProductId,
        quantity:Number($('pQuantity').value),
        min_quantity:Number($('pMinimum').value),
        landed_cost:Number($('pCost').value)
      };
      const invResult=await client.from('jimport_inventory_private').upsert(inventory,{onConflict:'product_id'}).select('product_id').maybeSingle();
      if(invResult.error){
        showSaveDiagnostic({stage:'inventario',operation:'UPSERT',id:savedProductId,error:invResult.error,payload:inventory,extra:'El producto sí se guardó en public.products, pero falló el guardado de cantidad/costo en jimport_inventory_private. Revisa tabla, columnas y permisos RLS.'});
        throw new Error('El producto se guardó, pero falló el inventario: '+invResult.error.message);
      }
      if(!invResult.data?.product_id){
        const error={message:'Supabase no confirmó la fila de inventario.',code:'INVENTORY_NO_ROW_RETURNED'};
        showSaveDiagnostic({stage:'inventario',operation:'UPSERT',id:savedProductId,error,payload:inventory,extra:'El producto sí se guardó; el inventario no devolvió una fila confirmada.'});
        throw new Error(error.message);
      }
      try{await window.JIMPORT_ERP_BARCODES?.afterSave(savedProductId,barcodeRequest);}catch(e){throw Error("Producto e inventario guardados; falta guardar el código: "+e.message+". Corrige el código y vuelve a guardar esta ficha.");}
      if(!id)form.hidden=true;
      autoStatus.textContent='✓ Producto, precios e inventario guardados correctamente.';
      note('Producto, precios e inventario guardados correctamente.');
      await refresh();
    } catch(err) {
      console.error('Error al guardar producto e inventario:',err);
      const detail=err?.message||String(err);
      autoStatus.textContent='No se guardó: '+detail;
      note('No se pudo completar el guardado: '+detail+'. Revisa el diagnóstico debajo del formulario.');
    } finally {
      autosaving=false;
      if(submitButton){submitButton.disabled=false;submitButton.textContent='Guardar producto';}
    }
  });

  // Importación masiva desde la plantilla Excel de JIMPORT o un CSV equivalente.
  const importButton=$("importProducts"), importInput=$("productImportFile"), importStatus=$("importStatus");
  function importNote(t){importStatus.textContent=t;importStatus.hidden=false;}
  const syncErpButton=$("syncErpCatalog");let exchangeBusy=false;
  function exchangeStatus(t){importNote(t);const el=$("exportErpStatus");if(el)el.textContent=t;}
  function exchangeLock(busy){exchangeBusy=busy;importButton.disabled=busy;if(syncErpButton)syncErpButton.disabled=busy;}
  syncErpButton?.addEventListener("click",async()=>{
    if(exchangeBusy)return;
    if(!client||!window.JIMPORT_ERP_SYNC||!window.XLSX){exchangeStatus("Recarga el administrador: no se pudo iniciar el intercambio ERP.");return;}
    exchangeLock(true);
    try{if(await window.JIMPORT_ERP_SYNC.runRemote(window.XLSX,client,exchangeStatus))await refresh();}
    catch(e){console.error(e);exchangeStatus("No se actualizaron productos. "+(e?.message||String(e)));}
    finally{exchangeLock(false);}
  });

  importButton.addEventListener("click",()=>{
    if(!window.XLSX){note("No se pudo cargar el lector de Excel. Comprueba tu conexión e inténtalo de nuevo.");return;}
    importInput.value="";importInput.click();
  });
  function normHeader(v){return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[_/]+/g," ").replace(/\s+/g," ");}
  function getVal(row,aliases){
    for(const alias of aliases){const key=normHeader(alias);for(const original of Object.keys(row)){if(normHeader(original)===key && row[original]!==undefined && row[original]!==null && String(row[original]).trim()!=="")return row[original];}}
    return "";
  }
  function asBool(v,defaultValue=true){
    if(v===undefined||v===null||String(v).trim()==="")return defaultValue;
    return ["si","sí","yes","true","1","activo","activa"].includes(String(v).trim().toLowerCase());
  }
  function asNumber(v,defaultValue=null){
    if(v===undefined||v===null||String(v).trim()==="")return defaultValue;
    if(typeof v==="number")return Number.isFinite(v)?v:defaultValue;
    const n=Number(String(v).trim().replace(/\s/g,"").replace(/\$/g,"").replace(",","."));
    return Number.isFinite(n)?n:defaultValue;
  }
  function mapImportRow(r,index){
    const name=optimizeName(getVal(r,["Nombre del producto","Nombre","Producto","name"]));
    const brand=String(getVal(r,["Marca","brand"])).trim();
    const price=asNumber(getVal(r,["Precio de venta","Precio","Precio (USD)","price"]),null);
    const category=String(getVal(r,["Categoría","Categoria","category"])||"VARIOS").trim().toUpperCase();
    const oldPrice=asNumber(getVal(r,["Precio anterior (opcional)","Precio anterior","old_price"]),null);
    const qty=asNumber(getVal(r,["Stock / Cantidad","Cantidad","Stock","quantity"]),null);
    const stockRaw=String(getVal(r,["Disponibilidad","Estado de stock","stock"])||"").trim().toLowerCase();
    let stock="En stock";
    // La disponibilidad explícita tiene prioridad para permitir marcar productos en camino,
    // incluso si todavía no tienen unidades físicas registradas.
    if(stockRaw.includes("lleg") || stockRaw.includes("próxim") || stockRaw.includes("proxim")) stock="Producto llegando";
    else if(["agotado","sin stock","out of stock"].includes(stockRaw) || qty===0) stock="Agotado";
    else if(["bajo pedido","por pedido","on order"].includes(stockRaw)) stock="Bajo pedido";
    else if(["en stock","disponible","in stock"].includes(stockRaw)) stock="En stock";
    const active=asBool(getVal(r,["Estado (activo/inactivo)","Estado","active"]),true);
    const model=String(getVal(r,["Modelo","Modelo / SKU","SKU / Código","SKU","Código","model"])).trim();
    const image=String(getVal(r,["URL de imagen principal","URL de imagen","Imagen","image_url"])).trim();
    return {rowNumber:index+2,item:{name,brand,model:model||null,price,old_price:oldPrice,stock,category,image_url:image||null,description:String(getVal(r,["Descripción","Descripcion","description"])).trim()||null,active}};
  }
  importInput.addEventListener("change",async()=>{
    const file=importInput.files&&importInput.files[0];if(!file||exchangeBusy)return;
    if(!client){note("Supabase no está configurado.");return;}
    if(!window.XLSX){note("No se pudo cargar el lector de Excel.");return;}
    exchangeLock(true);
    try{
      importNote("Leyendo archivo…");
      const data=await file.arrayBuffer();
      const book=window.XLSX.read(data,{type:"array"});
      if(window.JIMPORT_ERP_SYNC?.isERP(book,window.XLSX)){
        importButton.disabled=true;
        if(await window.JIMPORT_ERP_SYNC.run(book,window.XLSX,client,importNote))await refresh();
        return;
      }
      const sheet=book.Sheets[book.SheetNames[0]];
      const raw=window.XLSX.utils.sheet_to_json(sheet,{defval:"",raw:true});
      if(!raw.length){importNote("El archivo no contiene filas de productos.");return;}
      const mapped=raw.map((r,i)=>mapImportRow(r,i)).filter(x=>Object.values(x.item).some(v=>v!==null&&v!==""&&v!==undefined));
      const errors=[];
      for(const x of mapped){
        if(!x.item.name)errors.push(`Fila ${x.rowNumber}: falta el nombre del producto.`);
        if(!x.item.brand)errors.push(`Fila ${x.rowNumber}: falta la marca.`);
        if(x.item.price===null||x.item.price<0)errors.push(`Fila ${x.rowNumber}: el precio de venta debe ser un número igual o mayor que 0.`);
        if(x.item.old_price!==null&&x.item.old_price<0)errors.push(`Fila ${x.rowNumber}: el precio anterior no puede ser negativo.`);

        if(x.item.image_url&&!/^https?:\/\//i.test(x.item.image_url))errors.push(`Fila ${x.rowNumber}: la URL de imagen debe empezar por http:// o https://.`);
      }
      if(errors.length){importNote("No se importó ningún producto. Corrige estos errores y vuelve a intentarlo: "+errors.slice(0,8).join(" ")+(errors.length>8?` Y ${errors.length-8} error(es) más.`:""));return;}
      if(!mapped.length){importNote("No se encontraron filas con productos. Usa la hoja Productos de la plantilla JIMPORT.");return;}
      const incomingGroups=duplicateGroups([...rows,...mapped.map(x=>x.item)]);
      const existingIds=new Set(rows.map(p=>p.id));
      const risky=incomingGroups.filter(g=>g.some(p=>!existingIds.has(p.id)));
      if(risky.length){
        const names=risky.slice(0,5).map(g=>g[0].name).join(', ');
        importNote(`Importación detenida: se detectaron ${risky.length} posibles duplicados con el catálogo o dentro del Excel (${names}). Revisa los nombres y modelos antes de importar.`);
        return;
      }
      const count=mapped.length;
      if(!confirm(`Se van a importar ${count} producto(s). Los productos se agregarán al catálogo existente; no se eliminará ningún producto. ¿Continuar?`)){importNote("Importación cancelada.");return;}
      importButton.disabled=true;importNote(`Importando ${count} producto(s)…`);
      // Insert in batches to avoid request-size limits.
      let inserted=0;
      for(let i=0;i<mapped.length;i+=25){
        const batch=mapped.slice(i,i+25).map(x=>x.item);
        const {error}=await client.from("products").insert(batch);
        if(error){
          console.error("Error importando productos:",error);
          importNote(`Se importaron ${inserted} de ${count} producto(s). Falló el siguiente grupo: ${error.message||"error de base de datos"}. Revisa los datos y vuelve a importar solo los que faltan para evitar duplicados.`);
          await refresh();return;
        }
        inserted+=batch.length;
      }
      importNote(`Importación completada: ${inserted} producto(s) agregados correctamente.`);
      note(`Importación completada: ${inserted} producto(s) agregados correctamente.`);
      await refresh();
    }catch(err){console.error(err);importNote("No se pudo leer el archivo: "+(err?.message||String(err)));}
    finally{exchangeLock(false);}
  });

  async function remove(id){const p=rows.find(x=>x.id===id);if(!p)return;if(!confirm(`¿Eliminar “${p.name}” del catálogo?`))return;const {error}=await client.from("products").delete().eq("id",id);if(error){note("No se pudo eliminar el producto.");return;}note("Producto eliminado.");refresh();}
  function safe(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

  const promoForm=$("promotionForm");
  let promoRows=[];
  function populatePromoProducts(){
    const sel=$("promoProduct"), current=sel.value;
    sel.innerHTML='<option value="">Selecciona un producto del catálogo (opcional)</option>'+rows.map(p=>`<option value="${safe(p.id)}">${safe(p.brand)} · ${safe(p.name)} · ${money(p.price)}</option>`).join("");
    sel.value=current;
  }
  function showSelectedPromoProduct(){
    const p=rows.find(p=>p.id===$("promoProduct").value);
    $("promoProductInfo").innerHTML=p?`<div class="admin-row"><div class="mini-img">${p.image_url?`<img src="${safe(p.image_url)}" alt="">`:"📦"}</div><div class="admin-row-info"><b>${safe(p.name)}</b><span>${safe(p.brand)} · ${money(p.price)}</span><small>Los cambios de esta promoción no modifican el producto del catálogo.</small></div></div>`:"";
  }
  $("promoProduct").addEventListener("change",()=>{
    const p=rows.find(p=>p.id===$("promoProduct").value);
    showSelectedPromoProduct();if(!p)return;
    $("promoTitle").value=p.name;
    $("promoDescription").value=p.description||`${p.brand} · ${p.model||""} · Precio: ${money(p.price)}`;
    $("promoImage").value=p.image_url||"";
    $("promoLink").value="";
    $("promoButton").value="Ver producto";
    $("promoRegularPrice").value=p.price??"";
    $("promoSalePrice").value="";
  });
  $("newPromotion").addEventListener("click",()=>openPromotion());
  $("cancelPromotion").addEventListener("click",()=>promoForm.hidden=true);
  async function refreshPromotions(){
    if(!client)return;
    const {data,error}=await client.from("promotions").select("*").order("created_at",{ascending:false});
    if(error){
      console.error("Error al cargar promociones:",error);
      $("adminPromotions").innerHTML=`<div class="notice">No se pudieron cargar las promociones: ${safe(error.message||error.code||"Error desconocido")}. Si falta la tabla, ejecuta <b>promociones_supabase.sql</b> en Supabase → SQL Editor. No elimina tus productos.</div>`;
      return;
    }
    promoRows=data||[];drawPromotions();
  }
  function drawPromotions(){
    const el=$("adminPromotions");
    if(!promoRows.length){el.innerHTML='<div class="empty">Todavía no hay promociones. Pulsa “Añadir promoción” y selecciona un producto registrado.</div>';return;}
    el.innerHTML=promoRows.map(p=>`<article class="admin-row"><div class="mini-img">${p.image_url?`<img src="${safe(p.image_url)}" alt="">`:"✦"}</div><div class="admin-row-info"><b>${safe(p.title)}</b><span>${safe(p.description||"Sin descripción")}</span><strong>${p.sale_price!=null?`${money(p.sale_price)} (antes ${money(p.regular_price)}) · `:""}${p.active?"Visible en portada":"Oculta"}</strong></div><button class="button button-outline promo-edit" data-id="${safe(p.id)}" type="button">Editar</button><button class="button button-outline promo-toggle" data-id="${safe(p.id)}" type="button">${p.active?"Ocultar":"Activar"}</button><button class="button button-danger promo-delete" data-id="${safe(p.id)}" type="button">Eliminar</button></article>`).join("");
    el.querySelectorAll(".promo-edit").forEach(b=>b.onclick=()=>openPromotion(promoRows.find(p=>p.id===b.dataset.id)));
    el.querySelectorAll(".promo-delete").forEach(b=>b.onclick=()=>removePromotion(b.dataset.id));
    el.querySelectorAll(".promo-toggle").forEach(b=>b.onclick=async()=>{const p=promoRows.find(p=>p.id===b.dataset.id);const {error}=await client.from("promotions").update({active:!p.active}).eq("id",p.id);if(error)note("No se pudo cambiar la visibilidad: "+error.message);else await refreshPromotions();});
  }
  function promoLocalDate(value){if(!value)return '';const d=new Date(value),pad=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;}
  function openPromotion(p=null){
    populatePromoProducts();$("promoProduct").value="";showSelectedPromoProduct();
    $("promotionFormTitle").textContent=p?"Editar promoción":"Nueva promoción";
    $("promotionId").value=p?.id||"";$("promoProduct").value=p?.product_id||"";showSelectedPromoProduct();$("promoTitle").value=p?.title||"";$("promoDescription").value=p?.description||"";
    $("promoImage").value=p?.image_url||"";$("promoLink").value=p?.link_url||"";$("promoButton").value=p?.button_text||"Ver oferta";
    $("promoRegularPrice").value=p?.regular_price??"";$("promoSalePrice").value=p?.sale_price??"";
    $("promoStartAt").value=promoLocalDate(p?.start_at);$("promoEndAt").value=promoLocalDate(p?.end_at);
    $("promoActive").checked=p?.active!==false;promoForm.hidden=false;promoForm.scrollIntoView({behavior:"smooth",block:"start"});
  }
  promoForm.addEventListener("submit",async e=>{
    e.preventDefault();if(!client)return;
    const id=$("promotionId").value;
    const product=rows.find(p=>p.id===$("promoProduct").value);
    const image=$("promoImage").value.trim();
    if(!image){note("Añade una imagen al producto o pega una URL de imagen para esta promoción.");return;}
    const regular=$("promoRegularPrice").value, sale=$("promoSalePrice").value;
    if(sale!=="" && regular!=="" && Number(sale)>=Number(regular)){note("El precio promocional debe ser menor que el precio normal.");return;}
    const startRaw=$("promoStartAt").value,endRaw=$("promoEndAt").value;const start=startRaw?new Date(startRaw):null,end=endRaw?new Date(endRaw):null;if(start&&end&&end<=start){note("La fecha final de la oferta debe ser posterior a la inicial.");return;}
    const item={product_id:product?String(product.id):null,regular_price:regular===""?null:Number(regular),sale_price:sale===""?null:Number(sale),title:$("promoTitle").value.trim(),description:$("promoDescription").value.trim()||null,image_url:image,link_url:$("promoLink").value.trim()||(product?`index.html?buscar=${encodeURIComponent(product.model||product.name)}#productos`:null),button_text:$("promoButton").value.trim()||"Ver oferta",start_at:start?start.toISOString():null,end_at:end?end.toISOString():null,active:$("promoActive").checked};
    const result=id?await client.from("promotions").update(item).eq("id",id):await client.from("promotions").insert(item);
    if(result.error){note("No se pudo guardar la promoción: "+(result.error.message||"Error desconocido")+". Comprueba la tabla y los permisos en Supabase.");console.error(result.error);return;}
    promoForm.hidden=true;note("Promoción guardada correctamente.");await refreshPromotions();
  });
  async function removePromotion(id){
    const p=promoRows.find(x=>x.id===id);if(!p||!confirm(`¿Eliminar la promoción “${p.title}”?`))return;
    const {error}=await client.from("promotions").delete().eq("id",id);
    if(error){note("No se pudo eliminar la promoción: "+error.message);return;}note("Promoción eliminada.");refreshPromotions();
  }
  let reviewRows=[];
  const reviewStatus=$('reviewAdminStatus');

  const saleSelections=new Map();
  const saleManualPrices=new Map();
  const saleComboSelections=new Map();
  let saleCombos=[];
  async function loadSaleCombos(){
    if(!client)return;
    const {data,error}=await client.from('jimport_super_combos').select('id,name,items,combo_price,active').order('name');
    if(error){$('saleComboChoices').textContent='No se pudieron cargar los Súper Combos: '+error.message;return;}
    saleCombos=data||[];renderSaleCombos();
  }
  function renderSaleCombos(){
    const el=$('saleComboChoices');if(!el)return;
    el.replaceChildren();
    if(!saleCombos.length){el.textContent='No hay Súper Combos registrados.';return;}
    const term=($('saleComboSearch')?.value||'').trim().toLowerCase();
    for(const c of saleCombos){
      const id=String(c.id),sel=saleComboSelections.get(id),parts=(c.items||[]).map(x=>rows.find(p=>String(p.id)===String(x))).filter(Boolean);
      if(term&&!([c.name,...parts.flatMap(p=>[p.name,p.brand,p.model])].join(' ').toLowerCase().includes(term)))continue;
      const available=parts.length===(c.items||[]).length&&parts.every(p=>saleAvailable(p)!==null)?Math.min(...parts.map(p=>saleAvailable(p))):null;
      const card=document.createElement('article');card.className='sale-product-card sale-combo-card'+(sel?' is-selected':'');
      const title=document.createElement('strong');title.textContent=c.name;title.title=c.name;title.className='sale-combo-title';
      const desc=document.createElement('small');desc.textContent=parts.length+' productos incluidos';desc.title=parts.map(p=>p.name).join(' + ');desc.className='sale-combo-description';
      const stock=document.createElement('span');stock.className='sale-stock '+(available===0?'combo-out':available===1?'combo-low':'');stock.textContent=available===null?'Revisar inventario':`Combos disponibles: ${available}`;
      const check=document.createElement('input');check.type='checkbox';check.checked=!!sel;check.disabled=(available===null||available===0)&&!sel;
      const label=document.createElement('label');label.className='sale-card-check';label.append(check,document.createTextNode(' Seleccionar combo'));
      const qty=document.createElement('input');qty.type='number';qty.min='1';qty.step='1';qty.value=sel?.quantity||1;qty.disabled=!sel;qty.style.width='90px';
      check.addEventListener('change',()=>{if(check.checked){const prices={};parts.forEach(p=>prices[String(p.id)]='');saleComboSelections.set(id,{quantity:1,prices});}else saleComboSelections.delete(id);renderSaleCombos();renderSaleSummary();});
      qty.addEventListener('input',()=>{if(saleComboSelections.has(id)){saleComboSelections.get(id).quantity=Number(qty.value);renderSaleSummary();}});
      const fields=document.createElement('div');fields.style.display='grid';fields.style.gap='8px';fields.style.marginTop='8px';
      const qtyRow=document.createElement('label');qtyRow.textContent='Cantidad del combo: ';qtyRow.append(qty);fields.append(qtyRow);
      if(sel){
        const heading=document.createElement('small');heading.textContent='Ingresa el precio de venta manual de cada producto (no cambia con el modo público/mayorista):';fields.append(heading);
        parts.forEach(p=>{
          const row=document.createElement('label');row.style.display='flex';row.style.justifyContent='space-between';row.style.alignItems='center';row.style.gap='8px';
          const name=document.createElement('span');name.textContent=p.name;
          const price=document.createElement('input');price.type='number';price.min='0.01';price.step='0.01';price.placeholder='Precio $';price.value=sel.prices?.[String(p.id)]??'';price.style.width='120px';price.setAttribute('aria-label','Precio de venta de '+p.name);
          price.addEventListener('input',()=>{if(saleComboSelections.has(id)){saleComboSelections.get(id).prices[String(p.id)]=price.value;renderSaleSummary();}});
          row.append(name,price);fields.append(row);
        });
      }
      const gallery=document.createElement('div');gallery.className='sale-combo-gallery';
      for(const p of parts){const tile=document.createElement('div');tile.className='sale-combo-thumb';tile.title=p.name||'Producto';if(p.image_url||(Array.isArray(p.gallery_images)&&p.gallery_images[0])){const img=document.createElement('img');img.src=p.image_url||p.gallery_images[0];img.alt=p.name||'Producto';img.loading='eager';img.addEventListener('error',()=>{img.remove();tile.textContent='Sin foto';});tile.append(img);}else tile.textContent='Sin foto';gallery.append(tile);}
      if(!parts.length)gallery.textContent='Sin fotografías disponibles';
      fields.className='sale-combo-fields';qtyRow.className='sale-card-quantity';
      card.append(label,gallery,title,desc,stock,fields);el.append(card);
    }
    if(!el.children.length)el.textContent='No se encontraron combos.';
  }
  $('saleComboSearch')?.addEventListener('input',renderSaleCombos);

  const saleMoney=value=>'$'+Number(value||0).toFixed(2);
  const saleUnitPrice=p=>saleDisplayPriceMode==='wholesale'?Number(p?.wholesale_price??p?.price??0):saleDisplayPriceMode==='live'?window.JIMPORT_LIVE_PRICE.price(p):Number(p?.price||0);
  function saleAvailable(p){const inv=privateInventory[p?.id];if(!inv)return null;const q=Number(inv.quantity);return Number.isInteger(q)&&q>=0?q:null;}
  function populateSaleProducts(){
    const el=$('saleProductChoices');if(!el)return;
    const brandEl=$('saleBrandFilter');const oldBrand=brandEl?.value||'';
    const brands=[...new Set(rows.map(p=>String(p.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    if(brandEl){brandEl.replaceChildren(new Option('Todas las marcas',''),...brands.map(x=>new Option(x,x)));brandEl.value=brands.includes(oldBrand)?oldBrand:'';}
    const term=($('saleProductSearch')?.value||'').toLocaleLowerCase().trim();const brand=brandEl?.value||'';
    const matches=rows.filter(p=>(!brand||p.brand===brand)&&[p.name,p.brand,p.model].join(' ').toLocaleLowerCase().includes(term));
    $('saleProductCount').textContent=matches.length+' productos';
    el.innerHTML=matches.map(p=>{const id=String(p.id),qty=saleSelections.get(id)||1,stock=saleAvailable(p),out=stock===null||stock===0||String(p.stock||'').toLowerCase()==='agotado',selected=saleSelections.has(id),unitPrice=saleUnitPrice(p),missingPrice=unitPrice===null||!Number.isFinite(unitPrice);
      return `<article class="sale-product-card ${selected?'is-selected':''} ${out?'is-out':''}"><label class="sale-card-check"><input type="checkbox" data-sale-check="${safe(id)}" ${selected?'checked':''} ${((out&&!selected)||(missingPrice&&!selected))?'disabled':''}><span>Seleccionar</span></label><div class="sale-card-image">${p.image_url?`<img src="${safe(p.image_url)}" alt="${safe(p.name||'Producto')}" loading="lazy">`:'<span>📦</span>'}</div><div class="sale-card-info"><small>${safe(p.brand||'Sin marca')}</small><strong title="${safe(p.name||'Producto')}">${safe(p.name||'Producto')}</strong><b>${saleMoney(unitPrice)}</b><span class="sale-stock ${out||missingPrice?'empty':''}">${stock===null?'Inventario sin registrar':out?'Agotado':'Disponibles: '+stock}</span></div><label class="sale-card-quantity">Cantidad<input type="number" inputmode="numeric" data-sale-qty="${safe(id)}" min="1" ${stock!==null?'max="'+stock+'"':''} step="1" value="${qty}" ${selected?'':'disabled'}></label></article>`;}).join('')||'<p class="sale-empty">No se encontraron productos con estos filtros.</p>';
    el.querySelectorAll('[data-sale-check]').forEach(input=>input.addEventListener('change',()=>{const id=input.dataset.saleCheck;if(input.checked){saleSelections.set(id,1);saleManualPrices.set(id,String(saleUnitPrice(rows.find(p=>String(p.id)===id)).toFixed(2)));}else{saleSelections.delete(id);saleManualPrices.delete(id);}populateSaleProducts();}));
    el.querySelectorAll('[data-sale-qty]').forEach(input=>input.addEventListener('input',()=>{const id=input.dataset.saleQty;if(saleSelections.has(id)){saleSelections.set(id,input.value===''?0:Number(input.value));renderSaleSummary();}}));
    renderSaleSummary();
  }
  function updateSaleTotal(){
    const total=$('saleTotal');if(!total)return;
    let amount=0;
    for(const [id,qty] of saleSelections){const v=saleManualPrices.get(id),price=Number(v);if(v!==undefined&&v!==''&&Number.isFinite(price)&&price>0&&/^\d+(?:\.\d{1,2})?$/.test(v))amount+=price*qty;}
    for(const [id,selection] of saleComboSelections){const c=saleCombos.find(x=>String(x.id)===id);if(!c)continue;amount+=(c.items||[]).reduce((sum,pid)=>sum+Number(selection.prices?.[String(pid)]||0),0)*Number(selection.quantity||0);}
    total.textContent='Total estimado: '+saleMoney(amount)+' · '+saleSelections.size+' producto(s) y '+saleComboSelections.size+' combo(s)';
  }
  function renderSaleSummary(){
    const summary=$('saleSelectedItems'),total=$('saleTotal');if(!summary||!total)return;
    const chosen=[...saleSelections].map(([id,qty])=>({p:rows.find(p=>String(p.id)===id),qty})).filter(x=>x.p);
    summary.replaceChildren();let amount=0;
    for(const {p,qty} of chosen){
      const id=String(p.id),line=document.createElement('div');line.className='sale-summary-line';
      const name=document.createElement('span');name.textContent=p.name+' × '+qty;
      const priceWrap=document.createElement('label');priceWrap.className='sale-manual-price';
      const label=document.createElement('span');label.textContent='Precio unitario $';
      const input=document.createElement('input');input.type='number';input.inputMode='decimal';input.min='0.01';input.max='10000000';input.step='0.01';
      input.value=saleManualPrices.has(id)?saleManualPrices.get(id):String(saleUnitPrice(p).toFixed(2));
      input.setAttribute('aria-label','Precio de venta unitario de '+p.name);
      const subtotal=document.createElement('b');subtotal.className='sale-line-subtotal';
      const update=()=>{const v=input.value.trim(),number=Number(v),valid=v!==''&&Number.isFinite(number)&&number>0&&number<=10000000&&/^\d+(?:\.\d{1,2})?$/.test(v);
        input.setCustomValidity(valid?'':'Ingresa un precio mayor a cero, con máximo dos decimales.');
        subtotal.textContent=valid?saleMoney(number*qty):'Precio inválido';
        subtotal.classList.toggle('invalid',!valid);
      };
      input.addEventListener('input',()=>{saleManualPrices.set(id,input.value);update();updateSaleTotal();});
      priceWrap.append(label,input);line.append(name,priceWrap,subtotal);summary.append(line);
      update();
      const unitPrice=Number(input.value);if(input.validity.valid&&Number.isFinite(unitPrice))amount+=unitPrice*qty;
    }
    for(const [id,selection] of saleComboSelections){const c=saleCombos.find(x=>String(x.id)===id);if(!c)continue;const parts=(c.items||[]).map(x=>rows.find(p=>String(p.id)===String(x))).filter(Boolean);const subtotal=parts.reduce((sum,p)=>sum+Number(selection.prices?.[String(p.id)]||0),0);const complete=parts.length===(c.items||[]).length&&parts.every(p=>Number(selection.prices?.[String(p.id)]||0)>0);const line=document.createElement('div');line.className='sale-summary-line';const name=document.createElement('span');name.textContent='Súper Combo: '+c.name+' × '+selection.quantity;const price=document.createElement('b');price.textContent=complete?saleMoney(subtotal*selection.quantity):'Completa precios';line.append(name,price);summary.append(line);amount+=subtotal*selection.quantity;}
    if(!chosen.length&&!saleComboSelections.size)summary.textContent='Selecciona productos o Súper Combos para registrar la compra.';
    total.textContent='Total estimado: '+saleMoney(amount)+' · '+chosen.length+' producto(s) y '+saleComboSelections.size+' combo(s)';
  }
  $('saleProductSearch')?.addEventListener('input',populateSaleProducts);
  $('saleBrandFilter')?.addEventListener('change',populateSaleProducts);
  $('saleClearFilters')?.addEventListener('click',()=>{$('saleProductSearch').value='';$('saleBrandFilter').value='';populateSaleProducts();});
  $('saleClearSelection')?.addEventListener('click',()=>{saleSelections.clear();saleManualPrices.clear();saleComboSelections.clear();populateSaleProducts();renderSaleCombos();});

  // Reenvío independiente del registro de la venta. Nunca llama a la RPC de inventario.
  let saleSubmitting=false;
  const resendPanel=document.createElement('div');
  resendPanel.id='saleResendPanel';
  resendPanel.style.cssText='margin:16px 0;padding:16px;background:#f8fafc;color:#17263a;border:2px solid #94a3b8;border-radius:12px';
  $('saleResult').after(resendPanel);
  const makeSaleButton=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='button';b.textContent=label;b.onclick=fn;return b;};
  function saleShareActions(target,thanks,code,initial=false){
    const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:10px 0';
    function link(label,msg,base){const a=document.createElement('a');a.className='button';a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;a.href=base+encodeURIComponent(msg);return a;}
    const status=document.createElement('p');status.style.color='#334155';
    const copy=async msg=>{try{await navigator.clipboard.writeText(msg);status.textContent='Copiado. Pégalo directamente en el chat de WhatsApp.';}catch{const t=document.createElement('textarea');t.value=msg;t.readOnly=true;status.replaceChildren(t);t.focus();t.select();}};
    if(initial){actions.append(link('1. Enviar agradecimiento y enlace',thanks,'https://wa.me/?text='),link('2. Enviar código de compra',code,'https://wa.me/?text='));target.append(actions);return;}
    actions.append(link('Reenviar agradecimiento y enlace',thanks,'https://wa.me/?text='),link('Reenviar código de compra',code,'https://wa.me/?text='),makeSaleButton('Copiar agradecimiento y enlace',()=>copy(thanks)),makeSaleButton('Copiar código',()=>copy(code)),link('Abrir código en WhatsApp Web',code,'https://web.whatsapp.com/send?text='));
    target.append(actions,status);
  }
  async function saleHistoryKey(){const {data}=await client.auth.getSession();return authorized&&data?.session?.user?.id?'jimport-sale-resends-v1:'+data.session.user.id:null;}
  async function readSaleHistory(){const key=await saleHistoryKey();if(!key)return [];try{return JSON.parse(localStorage.getItem(key)||'[]').filter(x=>x&&x.code&&x.reference);}catch{return [];}}
  async function saveSaleHistory(entry){const key=await saleHistoryKey();if(!key)return false;try{const history=await readSaleHistory();localStorage.setItem(key,JSON.stringify([entry,...history.filter(x=>x.code!==entry.code)].slice(0,100)));return true;}catch{return false;}}
  async function renderSaleResends(){
    if(!authorized){resendPanel.replaceChildren();return;}
    const history=await readSaleHistory();if(!authorized)return;
    resendPanel.replaceChildren();
    const title=document.createElement('h3');title.textContent='Reenviar código de una compra ya registrada';resendPanel.append(title);
    const hint=document.createElement('p');hint.textContent='No registra otra venta ni descuenta stock. Historial de los últimos 100 códigos guardados en este navegador y cuenta. Si WhatsApp se queda cargando, copia el mensaje y pégalo en el chat.';resendPanel.append(hint);
    const select=document.createElement('select');select.setAttribute('aria-label','Compra guardada para reenviar');
    const empty=document.createElement('option');empty.value='';empty.textContent='Selecciona una compra guardada';select.append(empty);
    history.forEach((entry,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=entry.reference+' · '+new Date(entry.at).toLocaleString('es-EC');select.append(o);});
    const details=document.createElement('div');
    select.onchange=()=>{details.replaceChildren();if(select.value==='')return;const entry=history[Number(select.value)];const p=document.createElement('p');p.textContent='Código original: '+entry.code;details.append(p);saleShareActions(details,entry.thanks,entry.code);};
    resendPanel.append(select,details);
    const manual=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Reutilizar un código anterior que ya tengo';manual.append(summary);
    const instructions=document.createElement('p');instructions.textContent='Pega el código original que apareció al registrar la venta. No se genera otro código. Comprueba que corresponde a esa compra.';manual.append(instructions);
    const reference=document.createElement('input');reference.placeholder='Referencia de la venta registrada';reference.setAttribute('aria-label','Referencia de la venta registrada');
    const code=document.createElement('input');code.placeholder='JIMP-…';code.setAttribute('aria-label','Código original de compra');
    const result=document.createElement('div');
    manual.append(reference,code,makeSaleButton('Preparar reenvío sin descontar stock',async()=>{result.replaceChildren();const ref=reference.value.trim(),original=code.value.trim().toUpperCase();if(!authorized||!ref||!/^JIMP-[A-F0-9]{24}$/.test(original)){result.textContent='Ingresa la referencia y el código original completo.';return;}
      if(!confirm('¿Confirmas que este código pertenece a la venta ya registrada con referencia '+ref+'? Esta opción no valida el código ni modifica el inventario.'))return;
      const thanks='Hola, gracias por tu compra en JIMPORT. Puedes registrar tu opinión verificada aquí: '+new URL('calificar.html',location.href).href+' con el código original de tu compra. ¡Gracias por confiar en nosotros!';
      const saved=await saveSaleHistory({reference:ref,code:original,thanks,at:Date.now()});result.textContent=saved?'Código introducido guardado para reenviar.':'Código listo para reenviar; no se pudo guardar en este navegador.';saleShareActions(result,thanks,original);
    }),result);resendPanel.append(manual);
  }
  window.addEventListener('jimport-admin-ready',()=>{renderSaleResends().catch(()=>{});});
  $('logout').addEventListener('click',()=>{resendPanel.replaceChildren();$('saleResult').replaceChildren();});

  $('verifiedSaleForm')?.addEventListener('submit',async e=>{
    e.preventDefault();const out=$('saleResult');if(saleSubmitting||!authorized)return;
    const items=[...saleSelections].map(([product_id,quantity])=>({product_id,quantity,unit_price:Number(saleManualPrices.get(product_id))}));
    const combos=[...saleComboSelections].map(([combo_id,v])=>({combo_id,quantity:v.quantity,items:Object.entries(v.prices||{}).map(([product_id,unit_price])=>({product_id,unit_price:Number(unit_price)}))}));
    const reference=$('saleReference').value.trim(),customer=$('saleCustomer').value.trim(),withCode=$('saleWithCode').checked;
    if((!items.length&&!combos.length)||!reference||items.some(x=>{const p=rows.find(p=>String(p.id)===String(x.product_id));return !p||!saleManualPrices.has(String(x.product_id))||saleManualPrices.get(String(x.product_id))===''||!Number.isFinite(x.unit_price)||x.unit_price<=0||x.unit_price>10000000||!/^\d+(?:\.\d{1,2})?$/.test(saleManualPrices.get(String(x.product_id)));})||combos.some(x=>!Number.isInteger(x.quantity)||x.quantity<1||!x.items.length||x.items.some(i=>!Number.isFinite(i.unit_price)||i.unit_price<=0))||items.some(x=>!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>100000)){out.textContent='Selecciona productos, ingresa un precio válido (máximo dos decimales) para cada artículo y componente de los Súper Combos y completa la referencia.';return;}
    // Check registered references before any new stock mutation.
    saleSubmitting=true;const submit=$('verifiedSaleForm').querySelector('[type=submit]');submit.disabled=true;
    try{
    const previous=await readSaleHistory();
    if(previous.some(entry=>entry.reference===reference)){out.textContent='Esta referencia ya está registrada. No se descontó stock nuevamente. Usa el panel de reenvío.';return;}
    // Valida el inventario real, sumando artículos individuales y componentes de combos.
    const required=new Map();
    for(const x of items)required.set(x.product_id,(required.get(x.product_id)||0)+x.quantity);
    for(const c of combos)for(const part of c.items)required.set(part.product_id,(required.get(part.product_id)||0)+c.quantity);
    for(const [id,needed] of required){
      const product=rows.find(p=>String(p.id)===String(id));
      const available=product?saleAvailable(product):null;
      if(available===null){out.textContent='El producto «'+(product?.name||id)+'» no tiene inventario registrado. Ve a Productos → Editar, ingresa las unidades reales y guarda antes de vender.';return;}
      if(needed>available){out.textContent='Inventario insuficiente de «'+product.name+'»: necesitas '+needed+' y hay '+available+'. Actualiza el inventario antes de vender.';return;}
    }
    if(!confirm('¿Confirmas la venta de '+items.length+' producto(s) y '+combos.length+' Súper Combo(s)? Se descontará el inventario de todos sus componentes.'))return;
    out.textContent='Registrando venta…';
    const {data,error}=await client.rpc('jimport_register_sale_with_combos',{sale_items:items,sale_combos:combos,sale_reference:reference,customer_label:customer,generate_code:withCode});
    if(error){
      const msg=error.message||'Error desconocido';
      if(/Falta registrar inventario|Inventario insuficiente/i.test(msg)){
        out.textContent='No se pudo registrar la venta: '+msg+'. Actualiza el inventario del producto desde Productos → Editar y vuelve a intentar. Si hay productos antiguos sin inventario, ejecuta CORREGIR_INVENTARIO_VENTAS_JIMPORT.sql en Supabase.';
        await loadPrivate();populateSaleProducts();renderSaleCombos();
      }else if(/referencia.*registrada|venta ya registrada/i.test(msg))out.textContent='Esta referencia ya está registrada. No se descontó stock nuevamente. Usa el panel de reenvío.';else out.textContent='No se pudo registrar la venta: '+msg;
      return;
    }
    const code=data?.code||null;const url=new URL('calificar.html',location.href);
    out.replaceChildren();const heading=document.createElement('strong');heading.textContent='Venta registrada. '+items.length+' producto(s) y '+combos.length+' Súper Combo(s). Inventario actualizado.';out.append(heading);
    if(code){const label=document.createElement('p');label.textContent='Código único para toda la compra: '+code;out.append(label);
      const productNames=items.map(x=>{const p=rows.find(p=>String(p.id)===String(x.product_id));return (p?.name||'Producto')+' × '+x.quantity;});
      productNames.push(...combos.map(x=>(saleCombos.find(c=>String(c.id)===x.combo_id)?.name||'Súper Combo')+' × '+x.quantity));
      const greeting=customer?'Hola '+customer+', ':'Hola, ';
      const thanksMsg=greeting+'gracias por tu compra en JIMPORT.\n\nTu compra: '+productNames.join(', ')+'.\n\n¿Nos ayudarías calificando tu experiencia? Tu opinión nos ayuda a seguir mejorando.\n\nCalifícanos aquí: '+url.href+'\n\nPuedes usar el código que te enviaremos en un segundo mensaje en nuestra página para registrar tu calificación.\n\n¡Gracias por confiar en nosotros!';
      saleShareActions(out,thanksMsg,code,true);
      const saved=await saveSaleHistory({reference,code,thanks:thanksMsg,at:Date.now()}).catch(()=>false);
      const reminder=document.createElement('p');reminder.textContent=saved?'Código guardado en el historial de reenvío. No confirmes la venta otra vez.':'No se pudo guardar el código en este navegador. Conserva el código mostrado antes de cerrar.';
      out.append(reminder);renderSaleResends().catch(()=>{});

    }
    saleSelections.clear();saleManualPrices.clear();saleComboSelections.clear();$('verifiedSaleForm').reset();await refresh().catch(()=>{});populateSaleProducts();renderSaleCombos();
    }catch(err){out.textContent='No se pudo completar la comprobación. La venta podría estar registrada: verifica la referencia en el reporte antes de intentar nuevamente. No generes otra referencia para la misma venta.';}
    finally{saleSubmitting=false;submit.disabled=false;}
  });

  $('reloadReviews').addEventListener('click',refreshReviews);
  // Nuevas calificaciones pendientes visibles automáticamente en el administrador.
  setInterval(()=>{if(!document.hidden&&!dashboard.hidden)refreshReviews();},25000);
  async function refreshReviews(){
    if(!client)return;
    reviewStatus.textContent='Cargando opiniones…';
    const {data,error}=await client.from('reviews').select('id,name,rating,comment,approved,created_at').order('created_at',{ascending:false}).limit(200);
    if(error){reviewStatus.textContent='No se pudieron cargar las opiniones: '+(error.message||error.code||'Error desconocido')+'. Ejecuta REPARAR_PROMOCIONES_Y_OPINIONES.sql en el proyecto correcto de Supabase.';return;}
    reviewRows=data||[];
    const pending=reviewRows.filter(r=>!r.approved).length;
    reviewStatus.textContent=`${pending} pendiente(s) de aprobación · ${reviewRows.length} opinión(es) en total (máximo 200 recientes).`;
    const el=$('adminReviews');
    el.innerHTML=reviewRows.length?reviewRows.map(r=>`<article class="admin-row" style="align-items:start"><div class="admin-row-info"><b>${safe(r.name)} · ${'★'.repeat(Math.max(0,Math.min(5,r.rating)))}</b><span>${new Date(r.created_at).toLocaleDateString('es-EC')} · ${r.approved?'Publicada':'Pendiente'}</span><p style="white-space:pre-wrap;overflow-wrap:anywhere">${safe(r.comment)}</p></div><button type="button" class="button button-outline review-toggle" data-id="${r.id}">${r.approved?'Ocultar':'Aprobar'}</button><button type="button" class="button button-danger review-delete" data-id="${r.id}">Eliminar</button></article>`).join(''):'<p>Todavía no hay opiniones.</p>';
    el.querySelectorAll('.review-toggle').forEach(b=>b.addEventListener('click',()=>toggleReview(b.dataset.id,b)));
    el.querySelectorAll('.review-delete').forEach(b=>b.addEventListener('click',()=>deleteReview(b.dataset.id,b)));
  }
  async function toggleReview(id,button){
    const review=reviewRows.find(r=>String(r.id)===String(id));if(!review)return;
    button.disabled=true;
    const {error}=await client.from('reviews').update({approved:!review.approved}).eq('id',id);
    if(error){reviewStatus.textContent='No se pudo cambiar el estado de la opinión. Revisa los permisos de Supabase.';button.disabled=false;return;}
    await refreshReviews();
  }
  async function deleteReview(id,button){
    if(!confirm('¿Eliminar definitivamente esta opinión?'))return;
    button.disabled=true;
    const {error}=await client.from('reviews').delete().eq('id',id);
    if(error){reviewStatus.textContent='No se pudo eliminar la opinión. Revisa los permisos de Supabase.';button.disabled=false;return;}
    await refreshReviews();
  }
  // No mostrar el panel hasta que checkAdmin confirme la autorización.

})();

