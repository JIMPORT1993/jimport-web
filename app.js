(() => {
  const cfg = window.JIMPORT_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.startsWith("PEGA_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("PEGA_");
  const client = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const grid = document.getElementById("productGrid"), status = document.getElementById("status");
  const search = document.getElementById("search"), brandFilter = document.getElementById("brandFilter"), categoryFilter = document.getElementById("categoryFilter");
  const money = n => new Intl.NumberFormat("es-EC", {style:"currency",currency:cfg.CURRENCY || "USD"}).format(Number(n || 0));
  const productPhoto = p => p?.image_url ? "\n📷 Fotografía: " + p.image_url : "";
  const wa = (msg="Hola JIMPORT, quisiera información sobre sus productos.") => `https://wa.me/${(cfg.WHATSAPP_NUMBER||"").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`;
  const waIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.7-.4-2.3.6.6-2.3-.4-.7A8 8 0 0 1 12 4zm-3 3c-.6 0-1.5 1-1.5 2.3 0 2.8 3.5 6.5 6.6 7.2 1.4.3 2.9-.6 3-1.6.1-.5-2.5-1.8-2.8-1.6l-1 1.1c-1.5-.6-3-2-3.5-3.5l.8-.9c.2-.3-.8-3-1.6-3z"/></svg>';
  const waBadge = (href) => `<a class="jp-card-wa" target="_blank" rel="noopener noreferrer" aria-label="Consultar por WhatsApp" href="${esc(href)}">${waIcon}</a>`;
  const productWa = p => waBadge(wa("Hola JIMPORT, deseo información sobre "+p.name+"\n"+whatsappProductPrice(p)+productPhoto(p)+"\n"+location.origin+location.pathname+"?producto="+encodeURIComponent(p.id)));
  ["contactWhatsapp","floatWhatsapp"].forEach(id => { const el=document.getElementById(id); if(el) el.href=wa(); });
  document.getElementById("year").textContent = new Date().getFullYear();
  let rawProducts = [], products = [], heroIndex = 0, heroTimer = null, promotedProductIds = new Set(), displayPriceMode = "retail", blackFridayEnabled = false, blackFridayPercent = 6, liveShowDiscount = true;
  let campaignName = "Black Friday";
  const effectiveMode=p=>p.__weeklyOffer&&campaignName==='Ofertas de la Semana'&&campaignApplies(p)?(weeklyOptions[String(p.id)]?.mode||displayPriceMode):displayPriceMode;
  const effectivePercent=p=>campaignName==='Ofertas de la Semana'?0:blackFridayPercent;
  const basePrice = p => effectiveMode(p) === "wholesale" ? Number(p.wholesale_price ?? p.price ?? 0) : effectiveMode(p) === "live" ? livePrice(p) : Number(p.price || 0);
  const displayPrice = p => basePrice(p);
  const displayPriceText = p => money(displayPrice(p));
  const retailPrice = p => Number(p?.price || 0);
  const livePrice = p => window.JIMPORT_LIVE_PRICE.price(p);
  const liveDiscount = p => { const r=retailPrice(p), l=livePrice(p); return r>0 && l<r ? Math.round((r-l)/r*100) : 0; };
  const livePriceMarkup = p => { const l=livePrice(p), d=liveDiscount(p); return `<strong class="teaser-price jp-live-price">${money(l)}</strong>${liveShowDiscount&&d>0?`<span class="jp-live-discount">-${d}% LIVE</span>`:""}`; };
  const wholesalePrice = p => Number(p?.wholesale_price ?? p?.price ?? 0);
  // Black Friday es una capa visual sobre el modo seleccionado: NO cambia los precios guardados.

  let campaignScope='all',campaignIds=new Set(),weeklyIds=new Set(),weeklyOptions={},campaignEnd=null;
  const campaignApplies=p=>blackFridayEnabled&&(campaignName==='Ofertas de la Semana'?!!p.__weeklyOffer&&weeklyIds.has(String(p.id)):campaignScope!=='selected'||campaignIds.has(String(p.id)));
  function tickCampaign(){const box=document.getElementById('jpCountdown');const left=campaignEnd?Date.parse(campaignEnd)-Date.now():0;box.hidden=!(blackFridayEnabled&&left>0);if(left>0){let n=Math.ceil(left/1000);document.getElementById('jpCountdownTitle').textContent=campaignName+' · Termina en';document.getElementById('jpCountdownDigits').textContent=[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(' : ');}else if(campaignEnd&&blackFridayEnabled){syncOpenPagePrices();}}
  setInterval(tickCampaign,1000);
  function renderWeekly(){const section=document.getElementById('jpWeekly'),track=document.getElementById('jpWeeklyTrack');const list=uniqueProducts(rawProducts.filter(p=>p.active!==false&&!arrivalActive(p)&&weeklyIds.has(String(p.id))));section.hidden=!list.length||!blackFridayEnabled||campaignName!=='Ofertas de la Semana';if(section.hidden){track.replaceChildren();return;}const cards=list.map(p=>({...p,__weeklyOffer:true})).map(p=>`<article tabindex="0" role="button" class="jp-week-card" data-week-id="${esc(p.id)}" aria-label="Ver oferta de ${esc(p.name)}"><div class="jp-week-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:'✦'}</div><div class="jp-week-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3><a href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></h3><strong class="jp-week-cost">${displayPriceText(p)}</strong><span class="jp-week-offer">⚡ Precio especial</span></div>${productWa(p)}</article>`).join('');const group=cards.repeat(Math.max(1,Math.ceil(12/Math.max(1,list.length))));track.innerHTML=`<div class="jp-week-group">${group}</div><div class="jp-week-group" aria-hidden="true">${group}</div>`;track.querySelectorAll('[data-week-id]').forEach(b=>{const open=e=>{if(e.target.closest('a'))return;const p=list.find(x=>String(x.id)===b.dataset.weekId);if(p)openProductInfo({...p,__weeklyOffer:true});};b.onclick=open;b.onkeydown=e=>{if(e.target===b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(e);}};});}
  const blackFridayPrice = p => displayPrice(p);
  const blackFridayRegularPrice = p => campaignName==='Ofertas de la Semana'?basePrice(p):Math.ceil(blackFridayPrice(p) * (1 + blackFridayPercent / 100) - 1e-9);
  const blackFridayDiscount = p => campaignApplies(p) && basePrice(p) > 0 ? effectivePercent(p) : 0;
  const blackFridayPriceText = p => money(blackFridayPrice(p));
  const blackFridayBadge = discount => discount>0 ? `<span class="bf-discount-badge">-${discount}%</span>` : '';
  const blackFridayProductPrice = p => {
    if(!campaignApplies(p)) return `<strong class="teaser-price">${displayPriceText(p)}</strong>`;
    const d=blackFridayDiscount(p), regular=blackFridayRegularPrice(p), sale=blackFridayPrice(p);
    return d>0 ? `${blackFridayBadge(d)}<del class="bf-regular-price">${money(regular)}</del><strong class="teaser-price bf-sale-price">${money(sale)}</strong>` : `<strong class="teaser-price">${money(sale)}</strong>`;
  };
  const blackFridayComboSale = c => Number(c.combo_price||0);
  const blackFridayComboRegular = c => Math.ceil(blackFridayComboSale(c) * (1 + blackFridayPercent / 100) - 1e-9);
  const blackFridayComboDiscount = c => blackFridayEnabled && campaignName!=='Ofertas de la Semana' && campaignScope==='all' && blackFridayComboSale(c)>0 ? blackFridayPercent : 0;
  const blackFridayPromoSale = p => Number(p.sale_price||0);
  const blackFridayPromoRegular = p => Math.ceil(blackFridayPromoSale(p) * (1 + blackFridayPercent / 100) - 1e-9);
  const blackFridayPromoDiscount = p => blackFridayEnabled && campaignName!=='Ofertas de la Semana' && campaignScope==='all' && blackFridayPromoSale(p)>0 ? blackFridayPercent : 0;
  const knownBrands=[]; // Las marcas se obtienen de los productos reales, no de una lista fija.
  const demo = [
    {id:"demo1",name:"Hub USB-C 6 en 1",brand:"UGREEN",model:"Ejemplo",price:29.90,old_price:null,stock:"En stock",image_url:"",description:"Conecta tus dispositivos con una sola solución.",demo:true},
    {id:"demo2",name:"Cargador rápido USB-C",brand:"Anker",model:"Ejemplo",price:24.90,old_price:null,stock:"Bajo pedido",image_url:"",description:"Carga práctica para tus dispositivos compatibles.",demo:true},
    {id:"demo3",name:"Cable USB-C",brand:"UGREEN",model:"Ejemplo",price:8.50,old_price:null,stock:"Agotado",image_url:"",description:"Accesorio para uso diario.",demo:true}
  ];
  // Vuelve a consultar el modo antes de compartir un precio: evita valores obsoletos en pestañas abiertas.
  async function refreshPriceSettings(){
    if(!client) throw new Error('Sin conexión a Supabase');
    const {data,error}=await client.from('jimport_store_settings').select('*').eq('id','main').maybeSingle();
    if(error || !data) throw new Error(error?.message || 'No existe configuración de precios');
    displayPriceMode=['retail','wholesale','live'].includes(data.display_price_mode)?data.display_price_mode:'retail';
    campaignScope=data.campaign_scope||'all';campaignIds=new Set((data.campaign_product_ids||[]).map(String));weeklyIds=new Set((data.weekly_product_ids||[]).map(String));weeklyOptions=data.weekly_product_options||{};campaignEnd=data.campaign_end_at||null;blackFridayEnabled=data.black_friday_enabled===true&&(!campaignEnd||Date.parse(campaignEnd)>Date.now());
    campaignName=String(data.campaign_name||"Black Friday");
    blackFridayPercent=Number(data.black_friday_percent??6);
    liveShowDiscount=data.live_show_discount!==false;
    document.body.classList.toggle('black-friday-active',blackFridayEnabled);
    document.body.classList.toggle('live-price-active',displayPriceMode==='live'&&!blackFridayEnabled);
  }
  // Sincroniza pestañas abiertas: consulta liviana cada 5 segundos y al regresar a la pestaña.
  // Un solo origen de verdad: jimport_store_settings, sin caché local de precios.
  let lastSettingsSignature = null, priceSyncBusy = false;
  async function syncOpenPagePrices(){
    if(priceSyncBusy || !client) return;
    priceSyncBusy = true;
    try {
      await refreshPriceSettings();
      const settings = {display_price_mode:displayPriceMode,black_friday_enabled:blackFridayEnabled,campaign_name:campaignName,campaign_scope:campaignScope,campaign_product_ids:[...campaignIds],weekly_product_ids:[...weeklyIds],weekly_product_options:weeklyOptions,campaign_end_at:campaignEnd,black_friday_percent:blackFridayPercent,live_show_discount:liveShowDiscount};
      const signature = JSON.stringify(settings);
      if(lastSettingsSignature !== null && signature !== lastSettingsSignature){
        products=uniqueProducts(rawProducts);
        render();
        renderPromotion();
        updateOpenProductPrice();
        window.dispatchEvent(new CustomEvent('jimport:prices-changed',{detail:settings}));
      }
      lastSettingsSignature = signature;
    }catch(error){console.warn('JIMPORT: no se pudo sincronizar el precio; se reintentará.',error);}
    finally{priceSyncBusy = false;}
  }
  function updateOpenProductPrice(){
    const dlg=document.getElementById('jimportProductInfoDialog');
    if(!dlg?.open || !dlg.dataset.currentProductId) return;
    const p=products.find(x=>String(x.id)===dlg.dataset.currentProductId);
    const target=dlg.querySelector('[data-jp-current-price]');
    if(!p || !target) return;
    const priced={...p,__weeklyOffer:dlg.dataset.weeklyOffer==='true'};
    target.innerHTML=productDialogPriceMarkup(priced);
    setProductSEO(priced);
    const link=dlg.querySelector('a[href^="https://wa.me/"]');
    if(link)link.href=wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(priced)+productPhoto(p));
  }
  function productDialogPriceMarkup(p){
    const sale=blackFridayPrice(p), regular=blackFridayRegularPrice(p), discount=blackFridayEnabled?blackFridayDiscount(p):0;
    const live=livePrice(p), livePct=liveDiscount(p);
    return blackFridayEnabled&&discount>0
      ? `<div class="jimport-dialog-bf"><span class="jimport-dialog-bf-tag">${esc(campaignName.toUpperCase())}</span><p class="jimport-dialog-model">Precio anterior <del>${money(regular)}</del></p><strong class="jimport-dialog-price">Precio especial ${money(sale)}</strong><small class="jimport-dialog-save">-${discount}% ${esc(campaignName.toUpperCase())}</small></div>`

      : `<strong class="jimport-dialog-price">${displayPriceText(p)}</strong>`;
  }
  setInterval(syncOpenPagePrices,5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncOpenPagePrices();});
  window.addEventListener('focus',syncOpenPagePrices);
  function whatsappProductPrice(p){
    const price=displayPrice(p);
    const modeLabel=effectiveMode(p)==='wholesale'?'PRECIO POR MAYOR':effectiveMode(p)==='live'?'PRECIO LIVE':'PRECIO PÚBLICO';
    if(campaignName==='Ofertas de la Semana'&&campaignApplies(p))return `Precio especial: ${money(price)}`;
    return `Modalidad vigente: ${modeLabel}${campaignApplies(p)?' + '+campaignName.toUpperCase():''}\nPrecio del producto: ${money(price)}`;
  }
  // Recupera todos los productos publicados, incluso si el proyecto contiene más de 1000.
  // No se modifica ni se borra ningún registro de Supabase.
  let arrivals={enabled:false,items:[]}, arrivalSignature=null, arrivalSyncBusy=false;
  const arrivalEligible=p=>p.active!==false&&/^(en stock|disponible)$/i.test(String(p.stock||'').trim());
  const arrivalActive=p=>arrivals.enabled&&arrivalEligible(p)&&arrivals.items.some(x=>x.id===String(p.id)&&(!x.until||Date.parse(x.until)>Date.now()));
  const arrivalBadge=()=>'<span class="jp-new-badge">✦ NUEVO INGRESO</span>';
  function decorateArrival(el,p){if(!el||!arrivalActive(p))return;el.classList.add('jp-new-marked');if(arrivals.shine)el.classList.add('jp-new-shine');if(arrivals.glow)el.classList.add('jp-new-glow');el.insertAdjacentHTML('afterbegin',arrivalBadge());}
  async function loadArrivals(){try{const {data,error}=await client.from('jimport_new_arrivals').select('*').eq('id','main').maybeSingle();if(!error&&data&&Array.isArray(data.items))arrivals=data;}catch(e){console.warn('Nuevos ingresos no disponibles',e);}}
  function currentArrivalSignature(){return JSON.stringify([arrivals.enabled,arrivals.shine,arrivals.glow,arrivals.items.filter(x=>!x.until||Date.parse(x.until)>Date.now())]);}
  async function syncArrivals(){if(!client||arrivalSyncBusy||arrivalSignature===null)return;arrivalSyncBusy=true;try{await loadArrivals();const next=currentArrivalSignature();if(next!==arrivalSignature){arrivalSignature=next;render();}}finally{arrivalSyncBusy=false;}}
  setInterval(syncArrivals,5000);
  function renderArrivals(){const section=document.getElementById('jpNewArrivals'),track=document.getElementById('jpNewTrack');if(!section||!track)return;const list=arrivals.items.map(x=>rawProducts.find(p=>String(p.id)===x.id)).filter(p=>p&&arrivalActive(p));section.hidden=!list.length;track.replaceChildren();if(!list.length)return;const group=document.createElement('div');group.className='jp-new-group';for(const p of list){const b=document.createElement('button');b.type='button';b.className='jp-new-card';b.innerHTML=`<div class="jp-new-photo">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:''}</div><strong>${esc(p.name)}</strong><div>${blackFridayProductPrice(p)}</div><small>Ver producto →</small>`;decorateArrival(b,p);b.onclick=()=>openProductInfo(p);group.append(b);}track.append(group);if(list.length>3){const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('button').forEach((b,i)=>{b.tabIndex=-1;b.onclick=()=>openProductInfo(list[i]);});track.append(clone);track.classList.add('jp-new-moving');}else track.classList.remove('jp-new-moving');}
  async function load() {
    if (!client) { products=[]; status.textContent="No se pudo conectar con el catálogo. Comprueba config.js."; render(); return; }
    try {
      await refreshPriceSettings();
      await loadArrivals();
      arrivalSignature=currentArrivalSignature();
      lastSettingsSignature=JSON.stringify({display_price_mode:displayPriceMode,black_friday_enabled:blackFridayEnabled,campaign_name:campaignName,campaign_scope:campaignScope,campaign_product_ids:[...campaignIds],weekly_product_ids:[...weeklyIds],weekly_product_options:weeklyOptions,campaign_end_at:campaignEnd,black_friday_percent:blackFridayPercent,live_show_discount:liveShowDiscount});
      const all=[]; const batchSize=500;
      for(let offset=0;offset<50000;offset+=batchSize){
        const {data,error}=await client.from("products").select("*").order("created_at",{ascending:false}).range(offset,offset+batchSize-1);
        if(error) throw error;
        all.push(...(data||[]));
        if(!data || data.length<batchSize) break;
      }
      // Los productos antiguos sin columna active se consideran visibles.
      rawProducts=all.filter(p=>p.active!==false);
      products=uniqueProducts(rawProducts);
      render();
    } catch(error){
      console.error("JIMPORT: error al cargar productos",error);
      products=[];
      render();
      status.textContent="No se pudieron recuperar los productos de Supabase. Revisa la conexión y los permisos de lectura.";
    }
  }
  function norm(v){return String(v??"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");}
  // Una ficha por modelo/SKU en la interfaz; los registros originales permanecen en Supabase.
  // Evita fichas repetidas sin modificar registros de inventario en Supabase.
  // Para el Nano Charger naranja, conserva la ficha que NO está marcada "En stock".
  function uniqueProducts(rows){
    const normalizeName=v=>norm(v).replace(/[^a-z0-9]+/g," ").replace(/\\s+/g," ").trim();
    const groups=new Map();
    for(const p of rows){
      const brand=normalizeName(p.brand);
      const name=normalizeName(p.name);
      const sku=normalizeName(p.sku||p.codigo||p.code);
      const model=normalizeName(p.model);
      const nanoOrange=/\\bnano\\b/.test(name+" "+model) && /\\bcharger\\b|\\bcargador\\b/.test(name+" "+model) && /\\bnaranja\\b|\\borange\\b/.test(name+" "+model+" "+normalizeName(p.description));
      // El nombre exacto de producto prima sobre códigos diferentes en registros duplicados.
      const key=nanoOrange?"nano-charger-naranja":brand+"|"+(name?"name:"+name:sku?"sku:"+sku:"model:"+model);
      const existing=groups.get(key);
      if(!existing){groups.set(key,p);continue;}
      if(campaignName==='Ofertas de la Semana'&&blackFridayEnabled&&weeklyIds.has(String(p.id))!==weeklyIds.has(String(existing.id))){if(weeklyIds.has(String(p.id)))groups.set(key,p);continue;}
      const isInStock=x=>/^(en stock|disponible)$/i.test(String(x.stock||"").trim());
      const score=x=>(x.image_url?2:0)+(x.description?1:0)+(x.specifications?1:0);
      if(nanoOrange){
        if(isInStock(existing)&&!isInStock(p))groups.set(key,p);
        else if(isInStock(existing)===isInStock(p)&&score(p)>score(existing))groups.set(key,p);
      }else if(score(p)>score(existing))groups.set(key,p);
    }
    return [...groups.values()];
  }
  function productInfo(p){
    const parts=[p.description,p.specifications,p.features].filter(Boolean).map(v=>typeof v==='string'?v:JSON.stringify(v));
    return parts.length?parts.join('\n\n'):'Consulta las características con nuestro equipo de JIMPORT.';
  }
  // Ficha inteligente local: organiza y redacta los datos reales del catálogo sin API externa,
  // sin cuenta de ChatGPT y sin límites de consultas. No inventa especificaciones ausentes.
  function smartProductCopy(p){
    const raw=[p.description,p.specifications,p.features].filter(Boolean).map(v=>typeof v==='string'?v:JSON.stringify(v));
    const details=raw.join('\n\n').trim();
    const category=String(p.category||'accesorios').toLocaleLowerCase('es');
    const name=String(p.name||'este producto').trim();
    const intro=`${name} de ${p.brand||'JIMPORT'}${p.model?' · modelo '+p.model:''}.`;
    const benefits={
      cargadores:'Ideal para mantener tus dispositivos cargados. Verifica la potencia y el tipo de puerto de tu equipo antes de comprar.',
      cables:'Una solución práctica para conectar y cargar dispositivos compatibles. Revisa el tipo de conector y la potencia admitida.',
      audio:'Diseñado para acompañar tus actividades de entretenimiento, trabajo o comunicación. La experiencia depende de la compatibilidad del dispositivo.',
      hubs:'Permite ampliar las conexiones disponibles en equipos compatibles. Comprueba el tipo de puerto y las funciones admitidas por tu computadora.',
      'power banks':'Una alternativa portátil para disponer de energía cuando estás fuera de casa. La capacidad y velocidad dependen de las especificaciones del modelo.'
    };
    const key=Object.keys(benefits).find(k=>category.includes(k));
    return {intro,description:details||'JIMPORT todavía no ha registrado una descripción técnica detallada para este producto.',benefit:benefits[key]||'Accesorio seleccionado por JIMPORT. Consulta las especificaciones registradas y confirma la compatibilidad con tu equipo antes de realizar la compra.',hasDetails:!!details};
  }

  function visualImage(value){
    if(typeof value!=='string')return '';
    const url=value.trim();
    // Las fichas técnicas gráficas antiguas se conservan en los datos, pero no se muestran en la ficha pública.
    // Se mantienen intactas la portada, la galería y las imágenes HTTPS de bloques normales.
    if(/^\/assets\/fichas-tecnicas\/[0-9a-f-]{36}\.webp$/.test(url))return '';
    if(!/^https?:\/\//i.test(url))return '';
    let path;
    try{path=new URL(url).pathname;}catch{return '';}
    return discardedProductPhotos.has(path)?'':url;
  }

  function visualStory(p,gallery){
    const custom=Array.isArray(p.detail_blocks)?p.detail_blocks:[];
    const seen=new Set(gallery.map(photoKey));
    const blocks=[];
    for(const block of custom){
      if(!block||block.hidden===true)continue;
      const url=visualImage(block.image);
      const key=photoKey(url);
      const image=key&&!seen.has(key)?url:'';
      if(image)seen.add(key);
      if(block.text||image)blocks.push({...block,image});
    }
    if(!blocks.length)return '';
    return `<section class="jp-visual-story">${blocks.map(b=>`<article>${b.title?`<h3>${esc(b.title)}</h3>`:''}${b.text?`<p>${esc(b.text)}</p>`:''}${b.image?`<img src="${esc(b.image)}" alt="${b.image.startsWith('/')?'':esc(p.name)}" loading="lazy" decoding="async">`:''}</article>`).join('')}</section>`;
  }
  const jpEditorial40 = {"0298ee11-b5f2-4be0-97f7-4983c7512b91":{"hash":3736307012,"intro":"Energía para jornadas exigentes","cards":[{"title":"25.000 mAh","lines":["reserva portátil para tus equipos"]},{"title":"200 W","lines":["potencia total compartida"]},{"title":"USB-C1","lines":["hasta 140 W"]},{"title":"USB-C2","lines":["hasta 100 W"]},{"title":"Tres dispositivos","lines":["carga simultánea"]}]},"04e97f94-4e9b-4a0e-828c-251b0eb96ce9":{"hash":3151668314,"intro":"Un cargador para tu escritorio y tus viajes","cards":[{"title":"65 W","lines":["salida individual USB-C1"]},{"title":"Tres puertos","lines":["dos USB-C y un USB-A"]},{"title":"GaNInfinity","lines":["diseño compacto"]},{"title":"Cable incluido","lines":["listo para conectar"]}]},"0a0f5120-f25e-462f-83b5-340ee0b83aa6":{"hash":2451646424,"intro":"Dale personalidad a tu espacio de carga","cards":[{"title":"30 W","lines":["carga USB-C"]},{"title":"Pantalla LED","lines":["expresiones según la carga"]},{"title":"Diseño robot","lines":["acabado dorado Puppy Golden"]}]},"0b5b48d9-5d59-4da8-b410-c35608e3edb7":{"hash":543076977,"intro":"Conecta tus accesorios USB-A a un equipo USB-C","cards":[{"title":"10 Gbps","lines":["transferencia con equipos compatibles"]},{"title":"Formato delgado","lines":["facilita el acceso a puertos vecinos"]},{"title":"Conexión directa","lines":["USB-C macho a USB-A hembra"]}]},"123b6847-7ec2-414e-89d4-617bf4b73260":{"hash":3971959068,"intro":"Lleva energía para tu portátil y otros equipos","cards":[{"title":"20.000 mAh","lines":["capacidad portátil"]},{"title":"145 W","lines":["salida total"]},{"title":"100 W","lines":["máximo por un USB-C"]},{"title":"Carga dual","lines":["100 W + 45 W"]},{"title":"Cable integrado","lines":["menos accesorios sueltos"]}]},"13062d25-85fc-4d9a-b0bb-f424701e2a15":{"hash":3987759631,"intro":"Energía magnética con personalidad","cards":[{"title":"10.000 mAh","lines":["capacidad"]},{"title":"20 W","lines":["potencia indicada"]},{"title":"Pantalla TFT","lines":["consulta el nivel de batería"]},{"title":"Formato compacto","lines":["fácil de transportar"]}]},"1364bcaa-8be3-4bc3-8337-a8cada97edd0":{"hash":401585714,"intro":"Convierte tu SSD NVMe en almacenamiento portátil","cards":[{"title":"10 Gbps","lines":["interfaz USB 3.2 Gen 2"]},{"title":"Sin herramientas","lines":["instalación sencilla"]},{"title":"Formatos M.2","lines":["2230, 2242, 2260 y 2280"]},{"title":"Hasta 8 TB","lines":["capacidad admitida"]}]},"1444e0b6-8858-4155-a7d0-83988fb9e697":{"hash":928267289,"intro":"Captura tus partidas y contenido de video","cards":[{"title":"Entrada HDMI","lines":["hasta 4K a 30 Hz"]},{"title":"Captura 2K","lines":["hasta 30 fps"]},{"title":"Full HD","lines":["hasta 60 fps"]},{"title":"Compatibilidad","lines":["Windows, macOS y Linux"]}]},"148e0567-332b-475c-b613-bc4b7cc65ea3":{"hash":3754802034,"intro":"Potencia para recargar tus dispositivos compatibles","cards":[{"title":"100 W","lines":["potencia máxima indicada"]},{"title":"Uso diario","lines":["para equipos compatibles con carga USB"]},{"title":"Compatibilidad","lines":["comprueba el protocolo y cable de tu dispositivo"]}]},"1609292c-421c-44a1-b81c-6ed8a329846f":{"hash":3958690328,"intro":"Recupera la conexión de audio de tus equipos","cards":[{"title":"DAC","lines":["conversión de audio digital"]},{"title":"Conectividad","lines":["para dispositivos compatibles con el adaptador"]},{"title":"Uso diario","lines":["escucha música y contenido multimedia"]}]},"170011d7-41fa-4b86-a489-5e5d9a1c8991":{"hash":343674040,"intro":"Carga con un cable que muestra su estado","cards":[{"title":"100 W","lines":["carga Power Delivery compatible"]},{"title":"1 metro","lines":["alcance para escritorio"]},{"title":"Pantalla LED","lines":["indicador de carga"]},{"title":"USB-C","lines":["conexión en ambos extremos"]}]},"18967a43-2627-4776-89a3-9fbe639870c9":{"hash":3252935064,"intro":"Potencia y personalidad en tu escritorio","cards":[{"title":"65 W","lines":["potencia máxima"]},{"title":"Diseño robot","lines":["acabado púrpura"]},{"title":"USB-C","lines":["para portátiles y móviles compatibles"]},{"title":"Carga adaptable","lines":["según el equipo conectado"]}]},"1d8d7320-dcbe-4a43-a5ab-e71b2a780181":{"hash":780201862,"intro":"Recarga varios equipos con un robot compacto","cards":[{"title":"65 W","lines":["potencia máxima"]},{"title":"Tres puertos","lines":["dos USB-C y un USB-A"]},{"title":"GaN","lines":["formato eficiente"]},{"title":"Pantalla LED","lines":["estado de carga"]}]},"1dc3c496-f336-4dce-b491-0d3da54e297f":{"hash":2992530826,"intro":"Encuadra tus fotos y videos con mayor comodidad","cards":[{"title":"Rosca de 1/4","lines":["cámaras y accesorios compatibles"]},{"title":"Teléfonos","lines":["soporte de 4 a 7,2 pulgadas"]},{"title":"Aluminio","lines":["estructura ligera y resistente"]}]},"2668c986-34dc-4df4-9189-ffa335d9187c":{"hash":3023985319,"intro":"Lleva tus contenidos a una pantalla grande","cards":[{"title":"4K a 60 Hz","lines":["video de alta resolución"]},{"title":"2 metros","lines":["libertad de conexión"]},{"title":"Nailon trenzado","lines":["resistencia cotidiana"]},{"title":"Aluminio","lines":["favorece la disipación térmica"]},{"title":"Compatibilidad","lines":["requiere USB-C con salida de video"]}]},"27dad24e-f0f5-489d-b59d-cb8dbba163e9":{"hash":2759007437,"intro":"Carga inteligente en un formato fácil de llevar","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"AVS","lines":["ajuste inteligente de energía"]},{"title":"Diseño compacto","lines":["acabado borgoña"]}]},"2f98d506-ceac-477d-933a-4add7d759e1b":{"hash":4234543100,"intro":"Potencia de carga con mayor alcance","cards":[{"title":"240 W","lines":["potencia máxima indicada"]},{"title":"2 metros","lines":["distancia cómoda"]},{"title":"Trenzado","lines":["protección frente al desgaste"]},{"title":"USB-C","lines":["conexión en ambos extremos"]}]},"3199259e-d1a3-4421-902d-ab020d99e5ff":{"hash":3329612366,"intro":"Escucha música sin aislarte del entorno","cards":[{"title":"Oído abierto","lines":["conserva la percepción ambiental"]},{"title":"Diseño inalámbrico","lines":["libertad de movimiento"]},{"title":"Uso cotidiano","lines":["música, trabajo y actividad física"]}]},"323c5b43-ec43-446b-95f9-c473d2a68286":{"hash":1425761047,"intro":"Un cable para equipos de alta potencia","cards":[{"title":"240 W","lines":["carga con equipos compatibles"]},{"title":"1 metro","lines":["alcance práctico"]},{"title":"Diseño unibody","lines":["acabado uniforme y fácil de limpiar"]}]},"35452a96-f496-4724-9e43-4172c01d9fcf":{"hash":2644619261,"intro":"Recarga tus equipos durante el trayecto","cards":[{"title":"30 W","lines":["potencia indicada"]},{"title":"USB-C y USB-A","lines":["dos tipos de conexión"]},{"title":"Uso vehicular","lines":["para dispositivos compatibles"]}]},"3738a3b3-962a-466a-acfb-a0dadd98888a":{"hash":1304039602,"intro":"Carga diaria sin ocupar demasiado espacio","cards":[{"title":"20 W","lines":["potencia máxima"]},{"title":"GaN","lines":["formato compacto"]},{"title":"USB-C","lines":["un puerto de salida"]},{"title":"Acabado gris","lines":["diseño discreto"]}]},"3934beba-4ddd-4fee-bd51-363a114cdd23":{"hash":1124863423,"intro":"Una carga con un toque de color","cards":[{"title":"30 W","lines":["potencia máxima"]},{"title":"Diseño UNO","lines":["acabado lila"]},{"title":"USB-C","lines":["conexión para equipos compatibles"]}]},"3b542586-96e2-49b3-9ac9-efcbfe0ce0b0":{"hash":2079662167,"intro":"Aprovecha tu disco como almacenamiento externo","cards":[{"title":"SATA","lines":["interfaz de hasta 6 Gbps"]},{"title":"UASP","lines":["protocolo de transferencia acelerada"]},{"title":"USB-C","lines":["conexión al equipo"]},{"title":"Compatibilidad","lines":["Windows, Linux y Android según dispositivo"]}]},"3f6a717d-546f-4e62-9285-113ad41cc2dc":{"hash":2680291375,"intro":"Amplía las conexiones de tu portátil","cards":[{"title":"6 en 1","lines":["expansión de puertos"]},{"title":"HDMI","lines":["hasta 4K a 60 Hz"]},{"title":"USB","lines":["hasta 10 Gbps en puertos compatibles"]},{"title":"PD","lines":["entrada de hasta 100 W"]}]},"3f8f8c13-9424-4ccd-84b2-58b4f3672562":{"hash":4234543100,"intro":"Carga con libertad de movimiento","cards":[{"title":"100 W","lines":["potencia indicada"]},{"title":"2 metros","lines":["alcance extendido"]},{"title":"USB-C","lines":["conexión en ambos extremos"]},{"title":"Diseño UNO","lines":["identifica el modelo antes de elegir"]}]},"418eccf0-0799-457e-bd81-58f57b6de7e4":{"hash":3454614414,"intro":"Añade Bluetooth a tu computadora","cards":[{"title":"Bluetooth 5.3","lines":["conexión inalámbrica"]},{"title":"Hasta cinco dispositivos","lines":["conexión simultánea según compatibilidad"]},{"title":"USB-A","lines":["instalación en un puerto disponible"]}]},"46230ff1-f6db-4c89-8e0c-8a3960fb1ea5":{"hash":4157617146,"intro":"Captura fotos grupales sin pedir ayuda","cards":[{"title":"Trípode","lines":["apoyo para el teléfono"]},{"title":"Palo selfie","lines":["alcance para encuadres"]},{"title":"Control Bluetooth","lines":["disparo remoto compatible"]}]},"4a01418f-1370-41cc-b41c-a5b1c73bfa33":{"hash":2595756343,"intro":"Lleva una reserva de energía adherida a tu teléfono","cards":[{"title":"10.000 mAh","lines":["capacidad"]},{"title":"Sujeción magnética","lines":["para equipos compatibles"]},{"title":"Diseño portátil","lines":["uso durante el día"]}]},"4c1fefb0-8cea-48f7-a1d5-566ec3301bd3":{"hash":939807201,"intro":"Encuentra una posición cómoda para tu pantalla","cards":[{"title":"4 a 13 pulgadas","lines":["tamaño admitido"]},{"title":"Ángulo ajustable","lines":["de 5 a 150 grados"]},{"title":"Silicona antideslizante","lines":["ayuda a mantener el equipo estable"]}]},"4e16ea2f-1a70-4fba-915a-d04021fb2db0":{"hash":3770099116,"intro":"Transforma un puerto en un centro de conexiones","cards":[{"title":"9 en 1","lines":["expansión para portátil"]},{"title":"USB-C y USB-A","lines":["hasta 10 Gbps en puertos indicados"]},{"title":"HDMI","lines":["conecta una pantalla compatible"]}]},"52cc861e-29cf-4940-b05f-557af92c2232":{"hash":2908570660,"intro":"Evita cables enredados en tu mochila","cards":[{"title":"100 W","lines":["carga compatible"]},{"title":"1 metro","lines":["longitud"]},{"title":"Retráctil","lines":["recoge el cable cuando no lo uses"]},{"title":"Conectores reforzados","lines":["uso cotidiano"]}]},"52cf1a22-3949-47d8-9e4d-ae12c29e1f46":{"hash":2276044327,"intro":"Controla tu carga de un vistazo","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"GaN II","lines":["tecnología de carga"]},{"title":"Pantalla táctil","lines":["información en tiempo real"]}]},"53ed89eb-1060-452b-94ec-2f446ead31c4":{"hash":1036227571,"intro":"Conecta accesorios mediante USB","cards":[{"title":"USB-A","lines":["conexión al equipo"]},{"title":"Modelo US135","lines":["verifica el conector del accesorio antes de comprar"]}]},"5423fc77-ae37-4bff-89b6-87c09553babe":{"hash":4247921789,"intro":"Localiza tus pertenencias desde tu iPhone","cards":[{"title":"Apple Encontrar","lines":["localización mediante la red compatible"]},{"title":"Formato portátil","lines":["para llaves y mochilas"]},{"title":"Uso práctico","lines":["consulta la ubicación disponible desde la aplicación"]}]},"555bcdb3-d5b0-4b78-b052-76c1b6634997":{"hash":744919873,"intro":"Disfruta audio inalámbrico durante tu rutina","cards":[{"title":"Bluetooth 6.0","lines":["conectividad indicada"]},{"title":"Diseño FitBuds","lines":["acabado negro"]},{"title":"Uso diario","lines":["música y llamadas"]}]},"5560da62-1124-4b5b-8d49-8d2e1b7e11df":{"hash":4199162051,"intro":"Organiza tu zona de carga inalámbrica","cards":[{"title":"2 en 1","lines":["estación para dispositivos compatibles"]},{"title":"Diseño UNO","lines":["acabado gris"]},{"title":"Cable incluido","lines":["conexión de alimentación"]}]},"56988ba2-39b7-49e3-acd4-a052a1d28ff4":{"hash":2465198575,"intro":"Una reserva de energía para viajes y actividades al aire libre","cards":[{"title":"48.000 mAh","lines":["capacidad"]},{"title":"300 W","lines":["potencia indicada"]},{"title":"Pantalla","lines":["consulta el estado"]},{"title":"Luz LED","lines":["modos alto, bajo y SOS"]},{"title":"Asa","lines":["facilita el transporte"]}]},"5f6c2894-b0d3-4751-8c22-e153a4b3a85f":{"hash":1127608109,"intro":"Recarga tus equipos con un solo cargador","cards":[{"title":"100 W","lines":["potencia máxima"]},{"title":"Tres puertos","lines":["carga de varios dispositivos"]},{"title":"GaNInfinity","lines":["diseño compacto"]},{"title":"Cable incluido","lines":["conexión práctica"]}]},"618e38ea-9fdb-49dd-8221-de7c6df6508d":{"hash":3762949286,"intro":"Prepara tus conexiones de red","cards":[{"title":"RJ45","lines":["conector para red Ethernet"]},{"title":"Cat 6","lines":["categoría indicada"]},{"title":"Sin blindaje","lines":["verifica el tipo de cable de tu instalación"]}]},"61b8e255-37bb-484f-b314-67902e921742":{"hash":2435311715,"intro":"Libera espacio para jugar","cards":[{"title":"Formato 65%","lines":["diseño compacto"]},{"title":"Mecánico","lines":["switches Banana Crystal"]},{"title":"Tres modos","lines":["opciones de conexión"]},{"title":"RGB","lines":["iluminación personalizable según controles"]}]},"621a820b-897e-44fc-9345-8601f8802ee6":{"hash":3357047069,"intro":"Amplía tu portátil sin complicaciones","cards":[{"title":"7 en 1","lines":["expansión de conexiones"]},{"title":"USB","lines":["hasta 5 Gbps"]},{"title":"HDMI","lines":["salida 4K compatible"]},{"title":"PD","lines":["hasta 100 W de entrada"]},{"title":"Lector","lines":["acceso a tarjetas de memoria"]}]},"68e0c65a-d206-4915-8db0-83dd3ed172a2":{"hash":664625666,"intro":"Carga sin que el conector recto estorbe","cards":[{"title":"100 W","lines":["potencia indicada"]},{"title":"USB-C a USB-C","lines":["conexión directa"]},{"title":"Conector acodado","lines":["facilita el uso en espacios reducidos"]}]},"6ea87305-1702-4452-8eec-6085b3ef48bb":{"hash":344160736,"intro":"Más alcance para cargar tus equipos","cards":[{"title":"100 W","lines":["carga PD compatible"]},{"title":"3 metros","lines":["longitud extendida"]},{"title":"USB-C","lines":["conexión en ambos extremos"]}]},"745f403a-f2ae-4c44-8684-5d63b421b365":{"hash":40489089,"intro":"Potencia para tu rutina de carga","cards":[{"title":"65 W","lines":["potencia máxima"]},{"title":"Nexode","lines":["formato para equipos compatibles"]},{"title":"Uso diario","lines":["recarga móviles y otros dispositivos según su protocolo"]}]},"77124626-967c-48ea-82f7-3f1411191e26":{"hash":39960620,"intro":"Conecta varios accesorios a tu computadora","cards":[{"title":"Siete puertos USB-A","lines":["expansión de conexiones"]},{"title":"USB 3.0","lines":["transferencia compatible"]},{"title":"Alimentación","lines":["hub con suministro de energía"]}]},"77c2cb4f-53fd-405e-9cb3-73c128bd60d4":{"hash":3100802954,"intro":"Accede a tus fotos y archivos de memoria","cards":[{"title":"SD y microSD","lines":["dos ranuras"]},{"title":"5 Gbps","lines":["velocidad máxima indicada"]},{"title":"Hasta 2 TB","lines":["capacidad admitida"]},{"title":"Formato compacto","lines":["fácil de llevar"]}]},"793a3f37-f1c1-440a-be23-b0f85cf57b04":{"hash":4219188309,"intro":"Un teclado mecánico que ocupa poco espacio","cards":[{"title":"29 × 10 × 4 cm","lines":["dimensiones"]},{"title":"Retroiluminación","lines":["visibilidad y estilo"]},{"title":"Cable removible","lines":["transporte sencillo"]}]},"7b08ac82-67d2-48e0-aec1-30c035a4afb0":{"hash":545536722,"intro":"Carga con un diseño que destaca","cards":[{"title":"30 W","lines":["potencia máxima"]},{"title":"GaN II","lines":["tecnología de carga"]},{"title":"USB-C","lines":["para dispositivos compatibles"]},{"title":"Diseño UNO","lines":["formato robot"]}]},"7d2b6d9d-d21b-4a14-a436-3569120e6d93":{"hash":2252571349,"intro":"Una estación de carga para varios equipos","cards":[{"title":"140 W","lines":["potencia máxima indicada"]},{"title":"Cuatro dispositivos","lines":["carga simultánea"]},{"title":"Pantalla","lines":["información de carga"]},{"title":"ActiveShield 2.0","lines":["control térmico"]}]},"7e66e7f3-0b9d-4070-a011-e2067c93dfb7":{"hash":1573423124,"intro":"Energía portátil para tus jornadas de trabajo","cards":[{"title":"20.000 mAh","lines":["capacidad"]},{"title":"130 W","lines":["potencia total"]},{"title":"100 W","lines":["salida máxima OUT1"]},{"title":"Tres puertos","lines":["conexión de varios equipos"]}]},"8062c78f-5e2d-4024-967b-ddae7bc8ec47":{"hash":491980833,"intro":"Más espacio para el mouse y tus movimientos","cards":[{"title":"65%","lines":["formato compacto"]},{"title":"RGB","lines":["retroiluminación"]},{"title":"Switches mecánicos","lines":["respuesta individual"]},{"title":"Referencia y color","lines":["confirmar antes de comprar"]}]},"8300928e-5c90-4d5c-9970-d841706faa07":{"hash":3393378559,"intro":"Conecta tus dispositivos USB-C a cargadores USB-A","cards":[{"title":"USB 2.0","lines":["transferencia de datos"]},{"title":"2 A","lines":["corriente indicada"]},{"title":"Acabado negro","lines":["diseño discreto"]},{"title":"Longitud","lines":["confirma la variante de 1 o 1,5 metros"]}]},"86ff7ce8-f538-4a16-a95b-ee648632d2ce":{"hash":219702367,"intro":"Carga varios equipos durante tus viajes","cards":[{"title":"130 W","lines":["potencia total indicada"]},{"title":"Tres puertos","lines":["dos USB-C y un USB-A"]},{"title":"Protecciones","lines":["sobrecorriente y sobretemperatura"]},{"title":"Uso vehicular","lines":["comprueba la alimentación disponible"]}]},"89989750-eb11-46a3-a863-8ef910d20daa":{"hash":844466847,"intro":"Carga compacta para tu rutina","cards":[{"title":"25 W","lines":["potencia máxima"]},{"title":"GaN","lines":["diseño compacto"]},{"title":"PD 3.0","lines":["carga compatible"]},{"title":"USB-C","lines":["un puerto"]}]},"8c048772-8333-4be1-9325-483cb5d09db2":{"hash":2638670281,"intro":"Lleva energía sin cargar cables adicionales","cards":[{"title":"20.000 mAh","lines":["capacidad"]},{"title":"130 W","lines":["potencia total"]},{"title":"100 W","lines":["salida USB-C indicada"]},{"title":"Cable integrado","lines":["conexión práctica"]},{"title":"Tres dispositivos","lines":["carga simultánea"]}]},"8dacc8a1-44f7-4a6d-900c-17fa2ae12570":{"hash":604223751,"intro":"Controla la carga desde el propio adaptador","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"Pantalla","lines":["consulta el estado"]},{"title":"Modo cuidado","lines":["gestión térmica"]},{"title":"Acabado blanco","lines":["diseño discreto"]}]},"8f4ee625-cb3e-41f5-9489-103892a232ac":{"hash":2843209755,"intro":"Un cargador compacto para llevar a todas partes","cards":[{"title":"30 W","lines":["potencia máxima"]},{"title":"Enchufe plegable","lines":["ocupa menos espacio"]},{"title":"ActiveShield 2.0","lines":["monitorización térmica"]}]},"94de4476-c8a7-496f-ac14-555edafd55e8":{"hash":1650817951,"intro":"Organiza la carga de tus accesorios Apple","cards":[{"title":"Qi2","lines":["carga inalámbrica de hasta 15 W"]},{"title":"2 en 1","lines":["iPhone y AirPods compatibles"]},{"title":"USB-C de 5 W","lines":["conexión adicional"]},{"title":"Plegable","lines":["ajuste de altura y ángulo"]}]},"953b9884-2124-4ec4-8209-2cf9e5b4e244":{"hash":3860394732,"intro":"Carga tu portátil con un adaptador fácil de llevar","cards":[{"title":"65 W","lines":["potencia máxima"]},{"title":"USB-C","lines":["conexión compatible"]},{"title":"Nexode Air","lines":["diseño orientado a la portabilidad"]}]},"98243a60-e51a-4546-8fb6-f06b26293a9b":{"hash":4230104895,"intro":"Disfruta un teclado compacto para jugar","cards":[{"title":"TKL","lines":["formato sin teclado numérico"]},{"title":"Switches rojos","lines":["mecanismo de pulsación"]},{"title":"Rainbow","lines":["iluminación"]},{"title":"USB","lines":["conexión por cable"]},{"title":"Español","lines":["distribución indicada"]}]},"98c22439-b634-41ff-bed1-c527f5c99093":{"hash":2032227005,"intro":"Un robot que acompaña tu rutina de carga","cards":[{"title":"30 W","lines":["potencia máxima"]},{"title":"GaN","lines":["formato compacto"]},{"title":"Pantalla","lines":["indicador de carga"]},{"title":"USB-C","lines":["conexión compatible"]}]},"9a4bea4d-fe45-4da9-aeda-9543f01b5346":{"hash":3043331201,"intro":"Carga tus dispositivos con puerto Lightning","cards":[{"title":"USB-A a Lightning","lines":["conexión directa"]},{"title":"1 metro","lines":["longitud"]},{"title":"Trenzado","lines":["acabado resistente"]},{"title":"Negro","lines":["diseño discreto"]}]},"9ab3e4a3-5333-495b-81f7-5ffd285a741b":{"hash":1349202867,"intro":"Conecta tu equipo a un monitor DisplayPort","cards":[{"title":"DisplayPort 1.4","lines":["interfaz de video"]},{"title":"USB-C","lines":["requiere salida DP Alt Mode compatible"]},{"title":"Thunderbolt 3 y 4","lines":["compatibilidad indicada"]}]},"9e563c96-6f97-4e2c-9487-c9911d28f3fd":{"hash":3545387682,"intro":"Acerca tus conexiones USB a donde las necesitas","cards":[{"title":"3 metros","lines":["alcance extendido"]},{"title":"USB-A macho a hembra","lines":["extensión directa"]},{"title":"Blindaje múltiple","lines":["construcción del cable"]},{"title":"Versión USB","lines":["confirmar velocidad antes de comprar"]}]},"a03f8b59-11d1-4241-9c55-d27a77aa98a4":{"hash":2650754067,"intro":"Reutiliza tu SSD M.2 como unidad externa","cards":[{"title":"NVMe","lines":["formato de almacenamiento compatible"]},{"title":"Instalación sin herramientas","lines":["montaje sencillo"]},{"title":"Modelo CM767","lines":["verifica el SSD antes de comprar"]}]},"a0fca570-3ed9-423a-8f6b-9b439b7bcf50":{"hash":3701152712,"intro":"Carga equipos exigentes con un cable trenzado","cards":[{"title":"240 W","lines":["potencia indicada"]},{"title":"Nailon","lines":["recubrimiento trenzado"]},{"title":"USB-C","lines":["conexión en ambos extremos"]},{"title":"Longitud","lines":["confirmar variante antes de comprar"]}]},"a4243bfb-928a-4b21-b206-9a1267fbb03e":{"hash":964116285,"intro":"Conecta tu equipo con menos interferencia física","cards":[{"title":"100 W","lines":["carga máxima indicada"]},{"title":"480 Mbps","lines":["transferencia USB 2.0"]},{"title":"Conector acodado","lines":["acceso cómodo"]},{"title":"Aluminio y trenzado","lines":["construcción resistente"]},{"title":"Longitud","lines":["confirmar variante"]}]},"a8a213c9-0d8f-499c-af41-a4a80de129f3":{"hash":3853931040,"intro":"Consulta la carga de tus dispositivos","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"Pantalla","lines":["información visible"]},{"title":"GaN","lines":["tecnología de carga"]},{"title":"Acabado negro","lines":["diseño discreto"]}]},"a93274ca-e3de-44be-bfe3-e1053efcf79a":{"hash":1106295100,"intro":"Escucha música durante más tiempo","cards":[{"title":"32 horas","lines":["autonomía con estuche indicada"]},{"title":"Carga rápida","lines":["10 minutos para hasta 2 horas de música"]},{"title":"Inalámbricos","lines":["libertad de movimiento"]},{"title":"Acabado negro","lines":["diseño discreto"]}]},"af0b303f-910c-4619-b809-7d983a8f685b":{"hash":4155366845,"intro":"Conecta tus auriculares sin un cable que estorbe","cards":[{"title":"USB-C a 3,5 mm","lines":["conexión de audio"]},{"title":"DAC","lines":["conversión digital"]},{"title":"Ángulo de 90 grados","lines":["facilita el agarre del dispositivo"]}]},"b2cedaad-aa17-43e3-9667-2ead7af3ed23":{"hash":864288561,"intro":"Conecta equipos Mini DisplayPort a otras pantallas","cards":[{"title":"HDMI y VGA","lines":["opciones de salida"]},{"title":"Mini DisplayPort","lines":["entrada de video"]},{"title":"Uso práctico","lines":["monitores y proyectores compatibles"]}]},"b427cf96-4c75-4201-962c-727b23b80dba":{"hash":1961819642,"intro":"Carga con mayor libertad de movimiento","cards":[{"title":"60 W","lines":["potencia Power Delivery"]},{"title":"1,8 metros","lines":["alcance"]},{"title":"USB-C a USB-C","lines":["conexión directa"]},{"title":"Trenzado","lines":["recubrimiento resistente"]}]},"b6c24ea5-56b5-466b-961b-7101523e3f26":{"hash":4274693567,"intro":"Carga y sincroniza tus equipos USB-C","cards":[{"title":"60 W","lines":["potencia máxima indicada"]},{"title":"20 V/3 A","lines":["parámetros de carga"]},{"title":"2 metros","lines":["longitud"]},{"title":"USB 2.0","lines":["conexión de datos"]}]},"b7231988-e8d4-4b89-bca9-05159f4e839f":{"hash":3349208999,"intro":"Potencia compacta para tus dispositivos","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"GaN","lines":["tecnología de carga"]},{"title":"USB-C","lines":["para equipos compatibles"]}]},"b8932e6c-a67d-4469-90a3-fbbbdc53c5e8":{"hash":3091560316,"intro":"Conecta tu equipo a una red por cable","cards":[{"title":"Cat 6","lines":["categoría Ethernet"]},{"title":"1 Gbps","lines":["velocidad indicada"]},{"title":"2 metros","lines":["longitud"]},{"title":"RJ45","lines":["conexión directa"]}]},"be6bc73d-3036-4bdb-9511-54f9bf030b2c":{"hash":4005608137,"intro":"Conecta tu DJI Mic Mini a equipos Apple compatibles","cards":[{"title":"Lightning","lines":["interfaz del adaptador"]},{"title":"DJI Mic Mini","lines":["sistema específico"]},{"title":"Formato compacto","lines":["fácil de transportar"]}]},"bf0f4744-58ba-49c9-9b11-be60a252a246":{"hash":1193231923,"intro":"Carga tus equipos con un adaptador versátil","cards":[{"title":"30 W","lines":["potencia máxima"]},{"title":"PD 3.0, QC 3.0 y PPS","lines":["protocolos indicados"]},{"title":"Formato compacto","lines":["fácil de transportar"]}]},"c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038":{"hash":1678034478,"intro":"Graba tu voz con libertad de movimiento","cards":[{"title":"10 g","lines":["peso indicado del micrófono"]},{"title":"Conexión inalámbrica","lines":["grabación sin cable directo"]},{"title":"Formato compacto","lines":["entrevistas y creación de contenido"]}]},"c76b9747-5434-47c8-91b9-4a365a603c84":{"hash":1075169802,"intro":"Energía de bolsillo con cable incorporado","cards":[{"title":"10.000 mAh","lines":["capacidad"]},{"title":"55 W","lines":["potencia indicada"]},{"title":"Cable trenzado integrado","lines":["conexión práctica"]},{"title":"Correa","lines":["facilita el transporte"]}]},"cc66d816-e971-4413-ae9b-b66601ad6a6a":{"hash":4012797995,"intro":"Carga y sincroniza tus dispositivos Lightning","cards":[{"title":"USB-C a Lightning","lines":["conexión directa"]},{"title":"6 pies","lines":["aproximadamente 1,83 metros"]},{"title":"Trenzado","lines":["recubrimiento resistente"]}]},"ccd279a5-5ea6-4162-bf80-68cd02283880":{"hash":1788072334,"intro":"Recarga tus equipos sin cables sueltos","cards":[{"title":"45 W","lines":["potencia máxima indicada"]},{"title":"Cable retráctil","lines":["facilita el almacenamiento"]},{"title":"Dos puertos","lines":["conexiones de carga"]},{"title":"Protección contra sobrecarga","lines":["función indicada"]}]},"ce287cb5-1776-4de1-866c-28f627f91d34":{"hash":3634596737,"intro":"Un cable para energía, datos y video","cards":[{"title":"240 W","lines":["carga PD 3.1 compatible"]},{"title":"80 Gbps","lines":["velocidad indicada"]},{"title":"USB4","lines":["conexión de alta velocidad"]},{"title":"Video","lines":["hasta 16K según equipos compatibles"]}]},"d5ddb682-7df8-4661-8570-f159e6068624":{"hash":1543814674,"intro":"Multiplica las conexiones de tu computadora","cards":[{"title":"Cuatro puertos","lines":["expansión USB"]},{"title":"USB 3.0","lines":["transferencia compatible"]},{"title":"Uso práctico","lines":["teclado, mouse y memorias"]}]},"d67569f7-899d-4bd9-9831-55e7e5f1bf77":{"hash":3243031694,"intro":"Energía magnética para jornadas largas","cards":[{"title":"20.000 mAh","lines":["capacidad"]},{"title":"Qi2","lines":["carga inalámbrica de hasta 25 W"]},{"title":"Diseño MagFlow","lines":["conexión magnética compatible"]}]},"d85a046d-b907-44cd-96c6-c71d95bfb480":{"hash":339415153,"intro":"Escucha sin perder contacto con tu entorno","cards":[{"title":"Bluetooth 5.4","lines":["conexión inalámbrica"]},{"title":"Diseño abierto con clip","lines":["ajuste sin sellar el oído"]},{"title":"Acabado negro","lines":["estilo discreto"]}]},"d989d7ea-6bda-44fd-8b1b-ca6dbae890e6":{"hash":3558315812,"intro":"Potencia con personalidad para tu escritorio","cards":[{"title":"100 W","lines":["potencia máxima"]},{"title":"Pantalla TFT","lines":["expresiones de estado"]},{"title":"Diseño robot","lines":["acabado negro"]}]},"da69399b-1e98-4a42-854b-2151367993f9":{"hash":3239634411,"intro":"Añade una salida de audio a tu computadora","cards":[{"title":"USB","lines":["conexión al equipo"]},{"title":"Tarjeta de sonido externa","lines":["salida para auriculares"]},{"title":"15 cm","lines":["longitud indicada"]}]},"daf924b8-38b0-4221-a353-f11a51a21c78":{"hash":2117925679,"intro":"Carga tus dispositivos Apple compatibles","cards":[{"title":"MFi","lines":["certificación indicada"]},{"title":"USB-C a Lightning","lines":["conexión directa"]},{"title":"480 Mbps","lines":["transferencia de datos"]}]},"dd87e2ac-5b54-4be1-a870-f539e59968d3":{"hash":604223751,"intro":"Consulta el estado de carga de un vistazo","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"Pantalla","lines":["controles de estado y modo"]},{"title":"Modo cuidado","lines":["gestión térmica"]},{"title":"Acabado naranja","lines":["diseño distintivo"]}]},"e0933a65-22e2-4e63-8209-ace3e6a47f20":{"hash":3755121900,"intro":"Lleva energía magnética con un toque de color","cards":[{"title":"10.000 mAh","lines":["capacidad"]},{"title":"20 W","lines":["potencia indicada"]},{"title":"Soporte integrado","lines":["uso práctico"]},{"title":"Acabado púrpura","lines":["diseño UNO"]}]},"e439b505-22e1-4ad8-bddf-98d7fd66a168":{"hash":91459557,"intro":"Encuentra tu billetera sin añadir volumen","cards":[{"title":"1,7 mm","lines":["grosor indicado"]},{"title":"Apple Encontrar y Google Find Hub","lines":["redes compatibles"]},{"title":"80 dB","lines":["alerta sonora indicada"]}]},"eb8543f7-13dd-4bea-8b5b-0ddccd0fe5c8":{"hash":3961144820,"intro":"Mejora la captura de voz de tus contenidos","cards":[{"title":"24 bits/96 kHz","lines":["resolución de audio indicada"]},{"title":"Cardioide","lines":["captación enfocada"]},{"title":"DSP","lines":["reducción de ruido"]},{"title":"RGB","lines":["siete patrones de iluminación"]}]},"eda4d119-9fc8-4df5-ac73-372e6d1d1baf":{"hash":2579672791,"intro":"Mantén tu teléfono a la vista durante el trayecto","cards":[{"title":"Imán N52","lines":["sujeción magnética"]},{"title":"Gancho de ventilación","lines":["montaje en rejilla compatible"]},{"title":"Estructura metálica","lines":["soporte reforzado"]}]},"f02b5340-3231-42ed-a806-a5db416e2be0":{"hash":4227458507,"intro":"Carga rápida en un formato compacto","cards":[{"title":"45 W","lines":["potencia máxima"]},{"title":"GaN","lines":["tecnología de carga"]},{"title":"Power Delivery","lines":["ajuste según dispositivo"]},{"title":"Protecciones","lines":["sobrecorriente y sobretemperatura"]}]},"f058a8ab-d068-4c34-a601-3e74d92abae6":{"hash":1780376848,"intro":"Recarga tu teléfono sin conectar un cable","cards":[{"title":"10.000 mAh","lines":["capacidad"]},{"title":"Qi2","lines":["carga inalámbrica de 15 W"]},{"title":"30 W","lines":["potencia indicada del modelo"]},{"title":"Imanes N52","lines":["alineación magnética"]}]},"f1391ffa-bf06-460d-be37-2efa9ccd1b73":{"hash":1254339752,"intro":"Comparte una señal HDMI entre varias pantallas","cards":[{"title":"Una entrada y cuatro salidas","lines":["duplicación de señal"]},{"title":"4K a 60 Hz","lines":["resolución máxima indicada"]},{"title":"Audio y video","lines":["transmisión simultánea"]}]},"f713c25f-33aa-4dce-b514-65dd5dc0845e":{"hash":4234543100,"intro":"Carga con un cable de alta potencia","cards":[{"title":"240 W","lines":["potencia máxima indicada"]},{"title":"1 metro","lines":["longitud"]},{"title":"Trenzado de alta densidad","lines":["resistencia al desgaste"]},{"title":"USB-C","lines":["conexión en ambos extremos"]}]},"f8ffa888-fbf1-4cda-89aa-32c3d1a757f4":{"hash":2516766169,"intro":"Conéctate a tus reuniones y videollamadas","cards":[{"title":"USB","lines":["cámara para equipos compatibles"]},{"title":"Cubierta","lines":["privacidad cuando no la utilizas"]},{"title":"Resolución","lines":["confirmar variante, el catálogo contiene datos contradictorios"]}]},"fa999dcc-defd-4379-a1b6-1eeb72756108":{"hash":2407325817,"intro":"Carga tus equipos USB-C con un solo cable","cards":[{"title":"100 W","lines":["potencia máxima"]},{"title":"PD 3.0 y QC 3.0","lines":["protocolos indicados"]},{"title":"USB-C","lines":["conexión en ambos extremos"]}]},"fb60c8ae-9843-4905-b6b9-c0fce6a2977c":{"hash":3957245255,"intro":"Protege y organiza tu disco portátil","cards":[{"title":"2,5 pulgadas","lines":["formato de disco admitido"]},{"title":"EVA rígida","lines":["protección durante el transporte"]},{"title":"Compartimento","lines":["espacio para cables y accesorios pequeños"]}]},"fe8fd323-f3b9-47d1-8739-d55884e592c9":{"hash":805345757,"intro":"Amplía el alcance de tus conexiones USB","cards":[{"title":"5 Gbps","lines":["velocidad indicada"]},{"title":"1 metro","lines":["longitud"]},{"title":"USB 3.0","lines":["interfaz de extensión"]}]},"ff25e01b-7bfc-4497-9230-fe6366027b5f":{"hash":2721071528,"intro":"Conecta accesorios USB-A a tu equipo USB-C","cards":[{"title":"10 Gbps","lines":["transferencia con equipos compatibles"]},{"title":"2 A","lines":["corriente indicada"]},{"title":"OTG","lines":["conexión de periféricos compatibles"]},{"title":"Plug and play","lines":["conexión directa"]}]},"ff4f585d-cccf-479b-b4f2-2781b5a394c4":{"hash":1583828912,"intro":"Carga con un cable que aporta personalidad","cards":[{"title":"100 W","lines":["potencia PD indicada"]},{"title":"1 metro","lines":["longitud"]},{"title":"480 Mbps","lines":["transferencia de datos"]},{"title":"Acabado púrpura","lines":["diseño UNO"]}]},"ff7ee10b-1616-47f4-91a4-8496418dc147":{"hash":3573391283,"intro":"Conecta más accesorios a tu computadora","cards":[{"title":"Cuatro puertos","lines":["expansión USB 2.0"]},{"title":"1 metro","lines":["longitud del cable"]},{"title":"Windows, macOS y Linux","lines":["sistemas indicados"]},{"title":"Luz","lines":["indicador de encendido"]}]}};
  function jpSourceHash40(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
  function premiumDescription(p,gallery=[]){
    let raw=String(p.description||'').trim();if(!raw)return '';
    const candidate40=jpEditorial40[String(p.id)]; const editorial40=candidate40&&candidate40.hash===jpSourceHash40(raw)?candidate40:null;
    raw=raw.replace(/milliamp_hours/gi,'mAh').replace(/&amp;|&Amp;/gi,'&').replace(/(?:^|\n)\s*(?:Sobre este artículo|›?\s*Ver los detalles del producto|Ver más|About this item|See more)\s*(?=\n|$)/gi,'').replace(/18 meses de garant[ií]a en Sri Lanka/gi,'').replace(/\bc hip\b/gi,'chip').replace(/\s+([,.])/g,'$1');
    const name=String(p.name||''), category=String(p.category||'');
    const profiles=[
      [/power bank/i,'Energía que te acompaña','Lleva una reserva de energía para tus dispositivos compatibles cuando estés lejos de un enchufe.','Comprueba la potencia y el protocolo de carga de tu equipo.'],
      [/cargador|estación de carga/i,'Recarga a tu ritmo','Encuentra una solución de carga para tu rutina, en casa, oficina o de viaje.','La potencia efectiva depende del dispositivo y del cable compatible.'],
      [/cable|extensión/i,'Conecta con confianza','Elige la conexión adecuada para tus equipos y aprovecha las funciones indicadas en esta ficha.','Verifica ambos conectores, longitud y funciones antes de comprar.'],
      [/audífonos/i,'Tu contenido, a tu manera','Disfruta música, videos y conversaciones con un accesorio pensado para tu rutina.','Comprueba la conexión y las funciones compatibles con tu equipo.'],
      [/micrófono/i,'Dale protagonismo a tu voz','Prepara tu espacio de grabación, comunicación o creación de contenido.','Verifica la conexión y los equipos compatibles.'],
      [/hub|adaptador|splitter|lector|capturadora/i,'Más posibilidades de conexión','Organiza tus accesorios y amplía las posibilidades de tus equipos compatibles.','Comprueba los puertos y las funciones admitidas por tu dispositivo.'],
      [/carcasa|estuche/i,'Organiza y protege tu equipo','Elige un accesorio adecuado para tu unidad de almacenamiento.','Verifica el formato y las dimensiones compatibles.'],
      [/teclado/i,'Renueva tu espacio de trabajo y juego','Encuentra un teclado que se adapte a tu escritorio y a tu forma de usarlo.','Revisa la distribución, conexión y tipo de interruptor.']
    ];
    const profile=profiles.find(x=>x[0].test(name))||[null,'Tecnología para tu rutina','Descubre cómo este accesorio puede complementar tus equipos.','Consulta la compatibilidad antes de comprar.'];
    const headings=['Doble potencia para todo el día','Respetuoso con la piel y delgado','Inalámbrico y con cable','Tamaño perfecto','Seguridad superior','Diseñado para iPhone 17–12 Series'];
    for(const h of headings)raw=raw.split(h).join('\n## '+h+'\n');
    const blocks=[];let current={title:'Descripción general',lines:[]};
    const flush=()=>{if(current.lines.length)blocks.push(current);};
    const seen=new Set();
    for(let line of raw.split(/\n+/).map(x=>x.trim()).filter(Boolean)){
      if(/^#+$/.test(line))continue;
      if(/^#{1,6}\s+/.test(line)||/^(FICHA TÉCNICA|VENTAJAS PRINCIPALES|COMPATIBILIDAD|USOS RECOMENDADOS|CONTENIDO DE LA CAJA|ANTES DE COMPRAR|DATOS POR CONFIRMAR|Especificaciones técnicas|Características principales)$/i.test(line)){
        flush();current={title:line.replace(/^#+\s*/, '').trim(),lines:[]};continue;
      }
      line=line.replace(/\s*#{2,}\s*$/,'').replace(/\*\*|__/g,'').trim();if(!line)continue;
      const parts=line.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ])/);
      let chunk='';for(const part of parts){const key=part.toLowerCase().replace(/\s+/g,' ').trim();if(seen.has(key))continue;seen.add(key);if(chunk&&chunk.length+part.length>280){current.lines.push(chunk);chunk='';}chunk+=(chunk?' ':'')+part;}if(chunk)current.lines.push(chunk);
    }flush();
    if(!blocks.length)return '';
    // Iconografía semántica: el icono se elige leyendo título Y contenido del bloque,
    // además del nombre/categoría del producto. No se cambia ningún dato ni texto.
    const icons={
      stability:'<path d="M2 12h4l3-7 5 14 3-7h5"/>',
      refresh:'<path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 14-2m0 10a8 8 0 0 1-14 2"/>',
      heat:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0zM12 9v9"/>',
      audio:'<path d="M3 12h2l2-7 4 14 4-14 3 7h3"/>',
      weight:'<path d="M5 8h14l3 13H2z"/><circle cx="12" cy="5" r="3"/>',
      battery:'<path d="M3 7h16v10H3zM22 10v4M11 8l-3 5h5l-2 4"/>',
      power:'<path d="M13 2 4 14h7l-1 8 10-12h-7z"/>',
      magnet:'<path d="M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0zM4 8h5m6 0h5"/>',
      shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
      size:'<path d="M4 4h16v16H4zM4 9h4m-4 5h4m6-10v4"/>',
      headphones:'<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 12h4v8H3zm14 0h4v8h-4z"/>',
      cable:'<path d="M8 7V3H5v4m11 0V3h3v4M5 7h14v5a3 3 0 0 1-3 3h-2v3a3 3 0 0 1-6 0v-3"/>',
      monitor:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/>',
      usb:'<path d="M12 3v14m0-14-3 3m3-3 3 3M12 17l-4 4m4-4 4 4M8 21H6v-2m10 2h2v-2"/>',
      bluetooth:'<path d="m7 7 10 10-5 4V3l5 4L7 17"/>',
      wifi:'<path d="M5 9a11 11 0 0 1 14 0M8 12a6.5 6.5 0 0 1 8 0m-5 4a2 2 0 0 1 2 0m-1 4h.01"/>',
      microphone:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8"/>',
      speaker:'<path d="M4 10v4h4l5 4V6l-5 4H4zm12-1a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/>',
      camera:'<path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>',
      memory:'<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M8 3v3m4-3v3m4-3v3M8 18v3m4-3v3m4-3v3M8 10h8v4H8z"/>',
      keyboard:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/>',
      mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7m-6 0h12"/>',
      gamepad:'<path d="M6 9h12a4 4 0 0 1 3.8 5l-1 3a2 2 0 0 1-3.2 1l-3-2H9l-3 2a2 2 0 0 1-3.2-1l-1-3A4 4 0 0 1 6 9zM7 12v4m-2-2h4m7-1h.01M18 15h.01"/>',
      phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
      plug:'<path d="M8 2v6m8-6v6M6 8h12v3a6 6 0 0 1-6 6v5m-4-14V5h8v3"/>',
      link:'<path d="m10 8 3-3a4 4 0 0 1 6 6l-3 3M14 16l-3 3a4 4 0 0 1-6-6l3-3m0 6 8-8"/>',
      water:'<path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>'
    };
    const icon=k=>`<svg class="jp-v4-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
    const kind=(title,lines)=>{
      const t=(String(title||'')+' '+(Array.isArray(lines)?lines.join(' '):String(lines||''))).toLocaleLowerCase('es');
      const rules=[
        [/auricular|aud[ií]fono|headphone|diadema|cancelaci[oó]n de ruido/,'headphones'],
        [/micr[oó]fono|voz|grabaci[oó]n|transmisor|receptor de audio/,'microphone'],
        [/altavoz|parlante|bocina|woofer|subwoofer/,'speaker'],
        [/cable|trenzado|conector|conexi[oó]n f[ií]sica|longitud del cable/,'cable'],
        [/hdmi|monitor|pantalla|televisor|televisi[oó]n|proyector|4k|8k|resoluci[oó]n|video|v[ií]deo/,'monitor'],
        [/usb.?c|usb tipo.?c|tipo.?c|usb.?a|displayport|thunderbolt|puerto/,'usb'],
        [/bluetooth|emparejamiento|inal[aá]mbric|wifi|wi-fi|red|conectividad/,'bluetooth'],
        [/c[aá]mara|fotograf[ií]a|lente|grabaci[oó]n de video/,'camera'],
        [/teclado|teclas|switches/,'keyboard'],
        [/mouse|rat[oó]n|dpi|sensor [oó]ptico/,'mouse'],
        [/videojuego|gaming|jugador|gamepad|control de juego/,'gamepad'],
        [/memoria|almacenamiento|micro.?sd|tarjeta sd|ssd|disco|gb|tb/,'memory'],
        [/magn[eé]t|magsafe|iphone/,'magnet'],
        [/seguridad|protecci[oó]n|sobrecarga|sobrecalentamiento|cortocircuito|resistente|duradero|aluminio|nylon/,'shield'],
        [/impermeable|resistente al agua|salpicadura|ip67|ip68/,'water'],
        [/bater[ií]a|autonom[ií]a|capacidad|mah|todo el d[ií]a/,'battery'],
        [/carga|potencia|watt|pd |power delivery|gan/,'power'],
        [/enchufe|tomacorriente|adaptador de corriente|alimentaci[oó]n/,'plug'],
        [/bluetooth/,'bluetooth'],
        [/peso|dimensi[oó]n|tama[ñn]o|delgado|compacto|port[aá]til/,'size'],
        [/compatibilidad|compatible|dispositivo|equipo/,'link']
      ];
      const heading=String(title||'').toLowerCase();
      if(/estabilidad|estable|señal|interferencia/.test(heading))return 'stability';
      if(/fluidez|frecuencia|\b\d+\s*hz/.test(heading)&&!/resoluci/.test(heading))return 'refresh';
      if(/temperatura|disipaci|refrigeraci/.test(heading))return 'heat';
      if(/compatibilidad/.test(heading))return 'link';
      if(/resistente|duradero|durabilidad/.test(heading))return 'shield';
      if(/peso/.test(heading))return 'weight';
      if(/dimensi|tamaño/.test(heading))return 'size';
      if(/autonom|batería|capacidad/.test(heading))return 'battery';
      if(/potencia|carga rápida/.test(heading))return 'power';
      if(/protección|seguridad/.test(heading))return 'shield';
      if(/puertos|conexiones/.test(heading))return 'usb';
      if(/wifi|wi-fi/.test(heading))return 'wifi';
      for(const [rx,k] of rules)if(rx.test(heading))return k;
      for(const [rx,k] of rules)if(rx.test(t))return k;
      const product=(String(p.name||'')+' '+String(p.category||'')).toLocaleLowerCase('es');
      if(/auricular|aud[ií]fono|headphone/.test(product))return 'headphones';
      if(/micr[oó]fono/.test(product))return 'microphone';
      if(/cable/.test(product))return 'cable';
      if(/cargador/.test(product))return 'plug';
      if(/power.?bank|bater[ií]a/.test(product))return 'battery';
      if(/teclado/.test(product))return 'keyboard';
      if(/mouse|rat[oó]n/.test(product))return 'mouse';
      if(/hub|adaptador/.test(product))return 'usb';
      return '';
    };
    const source=String(p.name||'')+' '+raw;const metrics=[];
    const rules=[['Capacidad','battery',/\b\d[\d.,]*\s*mAh\b/gi],['Potencia indicada','power',/\b\d+(?:[.,]\d+)?\s*W\b/gi],['Fuerza magnética','magnet',/\b\d+(?:[.,]\d+)?\s*N\b/g],['Peso indicado','weight',/\b\d+(?:[.,]\d+)?\s*(?:gr|g)\b/gi],['Frecuencia','audio',/\b\d+(?:[.,]\d+)?\s*(?:kHz|Hz)\b/gi],['Almacenamiento / memoria','memory',/\b\d+(?:[.,]\d+)?\s*(?:GB|TB)\b/gi],['Bluetooth','link',/Bluetooth\s+\d+(?:\.\d+)?/gi],['Velocidad indicada','link',/\b\d+(?:[.,]\d+)?\s*(?:Gbps|Mbps)\b/gi],['Dimensiones','size',/\b\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?\s*(?:cm|mm)\b/gi]];
    for(const [label,k,rx] of rules){const values=[...new Set((source.match(rx)||[]).map(v=>v.replace(/\s+/g,' ').trim()))];if(values.length===1)metrics.push([label,values[0],k]);}
    const specs=[['Marca',p.brand],['Modelo',p.model],['Categoría',p.category],...metrics.map(([k,v])=>[k,v])].filter(x=>x[1]);
    const rename={'Respetuoso con la piel y delgado':'Diseño delgado y cómodo','Doble potencia para todo el día':'Energía para tu día','Tamaño perfecto':'Dimensiones y portabilidad','Inalámbrico y con cable':'Carga inalámbrica y por cable'};
    // V39: compact public view; preserve the full source in an optional disclosure.
    const compact=[];
    const add=(title,text)=>{if(!text||compact.some(b=>b.title===title||b.lines[0]===text))return;compact.push({title,lines:[text]});};
    const cleanShort=t=>t.replace(/^[•›\-]+\s*/,'').replace(/\s+/g,' ').trim();
    const generic=/^(descripción general|características adicionales|características principales|conexiones y puertos|especificaciones técnicas|ficha técnica)$/i;
    const noise=/ver más|sobre este artículo|acerca de este producto|garantía en sri lanka|https?:|\$\s*\d|^comprar\b|^marca\s|^modelo\s|^color\s/i;
    if(/usb.?c.*hdmi/i.test(name)&&/4k/i.test(raw)&&/60\s*hz/i.test(raw)){
      add('4K Ultra HD','Disfruta de contenido en alta resolución en una pantalla compatible.');
      add('Fluidez de 60 Hz','Visualiza tus contenidos a una frecuencia de hasta 60 Hz.');
      if(/estable|estabilidad/i.test(raw))add('Señal estable','Conexión directa de video entre equipos compatibles.');
      if(/(?:nailon|nylon).*trenzad/i.test(raw))add('Diseño resistente','Recubrimiento de nailon trenzado.');
      if(/2\s*metros/i.test(raw))add('Longitud','Cable de 2 metros.');
      if(/aluminio/i.test(raw))add('Carcasa de aluminio','Favorece la disipación del calor.');
    }
    for(const b of blocks){
      if(compact.length>=6)break;
      const title=rename[b.title]||b.title;
      if(generic.test(title)||title.length>65||noise.test(title))continue;
      const candidates=b.lines.flatMap(t=>t.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ])/)).map(cleanShort).filter(t=>t.length>=12&&t.split(/\s+/).length<=20&&!noise.test(t));
      if(candidates.length)add(title,candidates[0]);
    }
    for(const b of blocks){
      if(compact.length>=6)break;
      for(const t of b.lines.flatMap(t=>t.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ])/)).map(cleanShort)){
        if(compact.length>=6)break;
        if(t.length<15||t.split(/\s+/).length>20||noise.test(t)||!/[.!?]$/.test(t))continue;
        const k=kind('',[t]);const labels={power:'Carga y potencia',battery:'Batería y autonomía',usb:'Conectividad',cable:'Cable y conexión',shield:'Protección y diseño',monitor:'Video y pantalla',size:'Dimensiones',weight:'Peso',bluetooth:'Conexión Bluetooth',microphone:'Grabación de voz',headphones:'Audio',memory:'Almacenamiento',link:'Compatibilidad',heat:'Temperatura',stability:'Estabilidad'};
        if(labels[k])add(labels[k],t);
      }
    }
    const displayBlocks=editorial40?editorial40.cards:compact.length?compact:metrics.slice(0,4).map(([title,value])=>({title,lines:[value]}));
    const fullDetails=`<details class="jp-full-details"><summary>Ver información técnica completa</summary><div>${blocks.map(b=>`<section><h5>${esc(b.title)}</h5>${b.lines.map(t=>`<p>${esc(t)}</p>`).join('')}</section>`).join('')}</div></details>`;
    const photos=[...new Map(gallery.map(u=>[photoKey(u),u])).values()].filter(Boolean).slice(1,4);
    return `<section class="jp-rich-description jp-v4"><div class="jp-rich-heading"><small>JIMPORT · TECNOLOGÍA PREMIUM</small><h4>${esc(p.name||'Información del producto')}</h4><h5 class="jp-sales-title">${esc(editorial40?editorial40.intro:profile[1])}</h5>${editorial40?'':`<p>${esc(profile[2])}</p>`}</div>${!editorial40&&metrics.length?`<div class="jp-rich-metrics">${metrics.slice(0,4).map(([k,v,i])=>`<div>${icon(i)}<strong>${esc(v)}</strong><small>${esc(k)}</small></div>`).join('')}</div>`:''}<h5 class="jp-feature-label">Características destacadas</h5><div class="jp-rich-grid">${displayBlocks.map(b=>`<article>${kind(b.title,b.lines)?icon(kind(b.title,b.lines)):''}<h5>${esc(rename[b.title]||b.title)}</h5>${b.lines.map(t=>`<p>${esc(t)}</p>`).join('')}</article>`).join('')}</div><aside class="jp-buy-guide">${icon('link')}<div><strong>Antes de elegir</strong><p>${esc(/usb.?c.*hdmi/i.test(name)?'Tu puerto USB-C debe admitir salida de video para utilizar este cable.':profile[3])}</p></div></aside>${photos.length?`<div class="jp-v4-photos" aria-label="Vistas adicionales del producto">${photos.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img src="${esc(u)}" alt="${esc(p.name)}" loading="lazy"></a>`).join('')}</div>`:''}${specs.length?`<div class="jp-rich-spec"><h5>Especificaciones técnicas</h5><dl>${(editorial40?specs.slice(0,3):specs).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`:''}${fullDetails}</section>`;
  }
  function editorialProductMarkup(p, gallery){
    const name=norm(p.name||''), cat=norm(p.category||'');
    const raw=String(p.description||'');
    const clean=t=>String(t).trim();
    const flatten=v=>!v?[]:Array.isArray(v)?v.flatMap(flatten):typeof v==='object'?Object.entries(v).flatMap(([k,x])=>flatten(x).map(t=>k+': '+t)):String(v).split(/\n+/).map(clean).filter(Boolean);
    const sections={};let key='Descripción';
    for(const line of flatten(raw)){if(/^(especificaciones técnicas|identificación del producto|compatibilidad y uso|contenido del paquete|referencia de consulta|beneficios|características principales)$/i.test(line)){key=line;continue;} (sections[key]??=[]).push(line);}
    const hasTechnicalCard=Array.isArray(p.detail_blocks)&&p.detail_blocks.some(block=>typeof block?.image==='string'&&block.image.startsWith('/assets/fichas-tecnicas/'));
    if(hasTechnicalCard){
      return `<section class="jp-editorial jp-use">${Object.entries(sections).map(([label,lines])=>`<section class="jp-use-card"><h4>${esc(label)}</h4>${lines.map(line=>`<p>${esc(line)}</p>`).join('')}</section>`).join('')}</section>`;
    }
    const profiles=[
      [/power bank/, 'Energía de respaldo donde la necesites', ['Recarga tus dispositivos cuando no tengas un enchufe cerca: viajes, clases, trabajo o emergencias.','La capacidad en mAh indica la reserva de energía; los vatios indican la potencia de carga, no la autonomía.','La cantidad de recargas depende de la batería del equipo y las pérdidas de conversión.'], 'Comprueba el conector, protocolo y potencia requerida. Una laptop solo puede cargarse si admite la salida y el protocolo de esta batería.'],
      [/cargador/, 'Recarga tus equipos con el adaptador adecuado', ['Úsalo para recuperar batería en casa, oficina o durante desplazamientos, según el tipo de cargador.','La potencia anunciada es un límite; el dispositivo negocia la potencia que admite.','Si tiene varias salidas, la potencia puede repartirse al conectar varios equipos.'], 'Comprueba el puerto, protocolo de carga y cable de tu dispositivo.'],
      [/cable|extension/, 'Conecta tus dispositivos sin complicaciones', ['Sirve para enlazar equipos con los conectores indicados.','La carga, transferencia de datos y salida de video son funciones distintas: no todos los cables admiten las tres.'], 'Verifica ambos conectores y las funciones indicadas en la ficha.'],
      [/hub/, 'Amplía las conexiones de tu equipo', ['Organiza periféricos y accesorios desde un punto de conexión.','Resulta útil para escritorios y portátiles con pocos puertos.'], 'Comprueba el puerto anfitrión y las funciones de cada salida.'],
      [/carcasa|ssd/, 'Aprovecha una unidad de almacenamiento', ['Una carcasa compatible permite utilizar una unidad como almacenamiento externo.','Útil para transferir archivos y reutilizar unidades compatibles.'], 'Comprueba formato, interfaz y tamaño de la unidad.'],
      [/audifono|fitbuds|hitune/, 'Escucha y disfruta tu contenido', ['Útiles para música, videos y entretenimiento cotidiano.','El ajuste y la compatibilidad influyen en la experiencia de escucha.'], 'Comprueba el tipo de conexión y las funciones disponibles.'],
      [/microfono|mic mini/, 'Prepara tu equipo de grabación', ['Útil para producción de contenido y grabación de voz cuando se utiliza con equipos compatibles.'], 'Comprueba si es un micrófono o un accesorio del sistema y qué receptor o entrada requiere.'],
      [/teclado|saber/, 'Equipa tu escritorio', ['Pensado para escribir y controlar aplicaciones o juegos.'], 'Confirma distribución, conexión y tipo de interruptor antes de comprar.'],
      [/tripode|soporte/, 'Coloca tu dispositivo de forma práctica', ['Ayuda a posicionar el equipo compatible para trabajar, visualizar contenido o tomar fotografías, según el soporte.'], 'Comprueba dimensiones, peso y sistema de sujeción.'],
      [/rastreador/, 'Localiza objetos compatibles', ['Ayuda a encontrar objetos personales mediante el sistema de localización compatible.'], 'Comprueba aplicación, sistema operativo y alcance.'],
      [/adaptador|capturadora|splitter|lector|dac|conector|camara|estuche/, 'Una solución para tu equipo', ['Selecciona este accesorio según la función y las conexiones indicadas en sus especificaciones.'], 'Comprueba el modelo del equipo y los requisitos de conexión.']
    ];
    const profile=profiles.find(([rx])=>rx.test(name))||profiles.find(([rx])=>rx.test(cat))||[null,'Conoce su función',['Consulta los detalles registrados para elegir el accesorio adecuado.'],'Confirma la compatibilidad con tu equipo.'];
    const capacity=String(p.name||'').match(/\b\d[\d., ]*\s*mAh\b/i), power=String(p.name||'').match(/\b\d+(?:[.,]\d+)?\s*W\b/i);
    const metrics=[capacity&&['Capacidad',capacity[0]],power&&['Potencia anunciada',power[0]]].filter(Boolean);
    const facts=[...Object.entries(sections).filter(([k])=>/especificaciones|características/i.test(k)).flatMap(([,v])=>v),...flatten(p.specifications),...flatten(p.features)];
    const unique=v=>[...new Set(v)].filter(t=>!/^https?:|^consulta la presentación/i.test(t));
    const block=(title,items)=>unique(items).length?`<section class="jp-use-card"><h5>${esc(title)}</h5><ul>${unique(items).map(t=>`<li>${esc(t)}</li>`).join('')}</ul></section>`:'';
    const extra=[];if(String(p.model).toUpperCase()==='55365B')extra.push('El cable USB-C integrado reduce la necesidad de llevar un cable separado.','La pantalla digital permite consultar el estado de la batería.');
    const intro=sections['Descripción']||[];
    return `<section class="jp-editorial jp-use"><header><small>GUÍA DE COMPRA</small><h4>${esc(profile[1])}</h4>${intro.map(t=>`<p>${esc(t)}</p>`).join('')}</header>${metrics.length?`<div class="jp-editorial-metrics">${metrics.map(([k,v])=>`<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}</div>`:''}<div class="jp-use-grid">${block('¿Para qué sirve?',profile[2])}${block('Compatibilidad y uso',[profile[3],...Object.entries(sections).filter(([k])=>/compatibilidad/i.test(k)).flatMap(([,v])=>v)])}${block('Ventajas del modelo',[...(sections['Beneficios']||[]),...extra])}${block('Características registradas',facts)}${block('Usos recomendados',Object.entries(sections).filter(([k])=>/usos recomendados/i.test(k)).flatMap(([,v])=>v))}${block('Antes de comprar',Object.entries(sections).filter(([k])=>/antes de comprar/i.test(k)).flatMap(([,v])=>v))}${block('Contenido del paquete',Object.entries(sections).filter(([k])=>/contenido/i.test(k)).flatMap(([,v])=>v))}</div><section class="jp-editorial-spec"><h5>Identificación técnica</h5><dl>${[['Marca',p.brand],['Referencia',p.model],['Categoría',p.category],...metrics].filter(x=>x[1]).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section></section>`;
  }
  // IA generativa real mediante Gemini API (la clave permanece en Vercel, nunca en el navegador).
  // Cada navegador conserva el resultado para evitar repetir consultas y consumir cuota.
  async function generateProductDescriptionWithAI(p,dlg,smart){
    const button=dlg.querySelector('#jpAiGenerate'), target=dlg.querySelector('#jpAiGenerated');
    if(!button||!target)return;
    const source={name:p.name||'',brand:p.brand||'',model:p.model||'',category:p.category||'',description:p.description||'',specifications:p.specifications||'',features:p.features||'',sku:p.sku||''};
    const cacheKey='jimport-ai-v1-'+String(p.id)+'-'+btoa(unescape(encodeURIComponent(JSON.stringify(source)))).slice(0,80);
    try{
      const cached=localStorage.getItem(cacheKey);
      if(cached){renderGeneratedProductAI(target,JSON.parse(cached));button.textContent='✓ Descripción IA guardada';return;}
    }catch(_){ }
    button.disabled=true;button.textContent='✨ La IA está analizando el producto…';
    target.innerHTML='<p class="jp-ai-loading">Preparando una descripción técnica y comercial…</p>';
    try{
      const response=await fetch('/api/product-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product:source})});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.error||'La IA no está disponible temporalmente.');
      const result=payload.result;
      if(!result||!result.description)throw new Error('La IA devolvió una respuesta incompleta.');
      try{localStorage.setItem(cacheKey,JSON.stringify(result));}catch(_){ }
      renderGeneratedProductAI(target,result);button.textContent='✓ Descripción generada';
    }catch(error){
      target.innerHTML=`<p class="jp-ai-note">${esc(error.message||'No se pudo conectar con la IA.')} Se mantiene disponible la ficha inteligente básica.</p>`;
      button.textContent='↻ Intentar nuevamente';
    }finally{button.disabled=false;}
  }
  function renderGeneratedProductAI(target,data){
    const list=(v)=>Array.isArray(v)?v.filter(Boolean):[];
    const section=(title,items)=>items.length?`<h4>${title}</h4><ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
    target.innerHTML=`<div class="jp-ai-generated"><span class="jp-ai-generated-label">✦ CONTENIDO GENERADO CON IA</span><p>${esc(data.description)}</p>${section('Características principales',list(data.features))}${section('Compatibilidad',list(data.compatibility))}${section('Usos recomendados',list(data.use_cases))}${data.caution?`<p class="jp-ai-note">${esc(data.caution)}</p>`:''}</div>`;
  }

  const discardedProductPhotos=new Set([
  "/assets/productos/0298ee11-b5f2-4be0-97f7-4983c7512b91/43478b16560998c8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/0f8ea1da1d065b04.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/36060f04848b59db.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/37db4f77ae3d9bd8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/849b9f327d030ef8.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/a00e9ebe33754bb7.webp",
  "/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/d053e71fc3f2f476.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/4dc8b79a34fad8b3.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/4ecc89ed79047e45.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/7edea68ccedc25b4.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/d4389544daf247a8.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/dfd4d20f725c0c2d.webp",
  "/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/e3ff19a68fb0a96e.webp",
  "/assets/productos/123b6847-7ec2-414e-89d4-617bf4b73260/02eeaf1ee0e24650.webp",
  "/assets/productos/13062d25-85fc-4d9a-b0bb-f424701e2a15/a167849424b8dbdb.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/0511ce0af248faa0.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/12f250339c0bf99d.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/5494aa709d1900c7.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/ca0d970100e7c696.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/d89080821d241e2d.webp",
  "/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/f6caa8b75922b1e5.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/31669474cd0c927f.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/517e66477aa08207.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/8f7ded3ac0a98ee7.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/b5775e53ded987a9.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/db70c38186340edb.webp",
  "/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/f3145616c1089067.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/04f542c6c890dcd4.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/16d3da99cbc9cff9.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/1f7d3708ce89226d.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/2b38a07511a92c2c.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/8884f2c8e6375d96.webp",
  "/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/df00724a8e3568b6.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/2c8c6ebb7dd275a5.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/545d931edf3f8cc8.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/65a4a68b3b211ed8.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/7500bc1ba6d52132.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/79bfad3d4d0268b5.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/a4ddb8188673b44e.webp",
  "/assets/productos/18967a43-2627-4776-89a3-9fbe639870c9/a4fb87c85307c561.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/134b8da6b7afc1a2.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/1cfab1b0f5911103.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/2004e7e916c374a3.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/9e74f3bd67e3de38.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/b076dd63cb10a50a.webp",
  "/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/fe9bf9ac1e98ab6a.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/1780dbe10c0c9d45.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/1d3bfe9e6ac04e92.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/78a933e4f119032f.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/9af8e306d628d671.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/c3860c8d4a6cd249.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/c819c558c01bb5c7.webp",
  "/assets/productos/3199259e-d1a3-4421-902d-ab020d99e5ff/f673031309cb65bb.webp",
  "/assets/productos/35452a96-f496-4724-9e43-4172c01d9fcf/40d8ac3e8d067517.webp",
  "/assets/productos/35452a96-f496-4724-9e43-4172c01d9fcf/b5eab7c61eb541cf.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/20faedc10d8e33d7.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/3bb42ab9e2e9d388.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/ba7baebe31a20892.webp",
  "/assets/productos/3738a3b3-962a-466a-acfb-a0dadd98888a/d28684acaceb7ee3.webp",
  "/assets/productos/3934beba-4ddd-4fee-bd51-363a114cdd23/69cd5d4dcd362ce5.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/2338a8c8c9a89a5f.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/2ca46d129d125d5d.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/51d30b9832b0ad2e.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/5d5ee436ba0b0ffc.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/a83960e94807d722.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/e3dfe2f4394880b9.webp",
  "/assets/productos/3b542586-96e2-49b3-9ac9-efcbfe0ce0b0/edf8f6d63d116b1e.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/65c99bffc3c72c69.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/7bf026a1e5513070.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/91831b93b551265a.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/a370dfb811c357a2.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/a9a41213955fe0fe.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/e30af289e7f48ad4.webp",
  "/assets/productos/3f6a717d-546f-4e62-9285-113ad41cc2dc/f6526440665ac290.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/0934b91ad69f1af8.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/34070eb59daddc5c.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/6f575344969b94d5.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/9eab968cb2a81dd5.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/d549d74e7bd1a572.webp",
  "/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/fc3e302a46b7ba53.webp",
  "/assets/productos/53ed89eb-1060-452b-94ec-2f446ead31c4/ce947eb57efadbf2.webp",
  "/assets/productos/5423fc77-ae37-4bff-89b6-87c09553babe/983ab2db0ee128e1.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/127b2bcef91f95e9.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/41719f26c883c4ab.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/431b761d9fa7c023.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/540fcc8e983b7a0c.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/54d1cdcb6370fd74.webp",
  "/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/b07935335ff7737b.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/48e47cf4c20598d2.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/6462955c701595ee.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/74dbf5cc84706b59.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/8c9f057ec5fc519a.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/94462ae1356295fc.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/cbe1dd7850f675ae.webp",
  "/assets/productos/5f6c2894-b0d3-4751-8c22-e153a4b3a85f/fc7140a26514404e.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/2a32a72f327d8bf6.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/3d6bf4c3f76f7069.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/46a4838dcf8e7b32.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/67bafc774232d788.webp",
  "/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/b2a45855c0d1b0cd.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/27b7426a141ba5dd.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/2a6591c38b71eaab.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/394ce5ec1eafa147.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/832f478506a551a3.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/919dc9824d579b42.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/c2ee96045157d5b5.webp",
  "/assets/productos/61b8e255-37bb-484f-b314-67902e921742/da2df004d821d590.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/0dcf968b9421a74f.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/7ccc8f0fc52a4928.webp",
  "/assets/productos/621a820b-897e-44fc-9345-8601f8802ee6/cca52fb2c2eac16b.webp",
  "/assets/productos/68e0c65a-d206-4915-8db0-83dd3ed172a2/6452ad88120d43d5.webp",
  "/assets/productos/745f403a-f2ae-4c44-8684-5d63b421b365/79a9ab7dd0415937.webp",
  "/assets/productos/77124626-967c-48ea-82f7-3f1411191e26/4cd8357e2520c793.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/192e77197f6f82dc.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/5e35980c8907596b.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/61fa715da7205f0a.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/8181d96772514306.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/837860e3db894731.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/977904c68770a8f9.webp",
  "/assets/productos/77c2cb4f-53fd-405e-9cb3-73c128bd60d4/bd1c68ea7d071dd4.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/1c259a72ffebe86c.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/34285faf21e1ceeb.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/734758b8a8fc39c4.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/a0bb48aee7ee5683.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/acf6637d6e71e73a.webp",
  "/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/cfd51581c109565a.webp",
  "/assets/productos/8300928e-5c90-4d5c-9970-d841706faa07/7f8c66a754cb7871.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/0f325b22a242d2d7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/246d61245cf8d1d7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/30d193507d5b524d.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/471ad9618204c698.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/668c2d5ad1f8ab1e.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/6d45a7cbafb0a1a7.webp",
  "/assets/productos/89989750-eb11-46a3-a863-8ef910d20daa/b2d757bf1c73982c.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/0d7ef46335f79c67.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/328f374a1ebdfd15.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/441e8d394457bfe0.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/5fd8d94dc3ff1984.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/6c0311aaabafacd6.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/852a404da3a1b393.webp",
  "/assets/productos/94de4476-c8a7-496f-ac14-555edafd55e8/cf72ce03d7f8c5f1.webp",
  "/assets/productos/953b9884-2124-4ec4-8209-2cf9e5b4e244/2c99ff85538e4969.webp",
  "/assets/productos/98243a60-e51a-4546-8fb6-f06b26293a9b/f58d4a80fceb721a.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/0c58ed347f70ec34.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/434e7321bd267569.webp",
  "/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/f6910531bfe5ae6f.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/083175767ded0623.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/5319c9a8ee91bfba.webp",
  "/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/c2f1e52529f21ec4.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/11f6e22fdb40cd07.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/7124eb2cdd8fbd74.webp",
  "/assets/productos/9e563c96-6f97-4e2c-9487-c9911d28f3fd/f185e697d1a4d5ba.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/1e60f23e3375051e.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/8495b129aef0e506.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/861ab856645fd241.webp",
  "/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/d1c110c40dcc7e38.webp",
  "/assets/productos/a4243bfb-928a-4b21-b206-9a1267fbb03e/25f8df65d4e228d5.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/26e6553bc616a532.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/5a792f77bf474699.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/8997e2fd7da0d29e.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/a57fcf72bde903cd.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/a6783cc5a9d13dc8.webp",
  "/assets/productos/a93274ca-e3de-44be-bfe3-e1053efcf79a/ad7e5777d806e687.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/066aa356e48fba7b.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/3c8d6e2f9985b545.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/40367dc5423e231e.webp",
  "/assets/productos/af0b303f-910c-4619-b809-7d983a8f685b/e7ed14167b604fd0.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/27c5a28986354896.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/574c4a8454ae9fbb.webp",
  "/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/b2f350d6f2ccd138.webp",
  "/assets/productos/b7231988-e8d4-4b89-bca9-05159f4e839f/6e76491d404f7c95.webp",
  "/assets/productos/b8932e6c-a67d-4469-90a3-fbbbdc53c5e8/149d9327a87b6c5d.webp",
  "/assets/productos/b8932e6c-a67d-4469-90a3-fbbbdc53c5e8/5bfe7aa42c282f07.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/216f7a7e4444f854.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/5003db4854b530a5.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/8d1c6e2b86380edb.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/8f6321158ce10cd9.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/a95b4a77ef7218cc.webp",
  "/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/ef69e529057a98db.webp",
  "/assets/productos/c76b9747-5434-47c8-91b9-4a365a603c84/5b0e716189e1ee97.webp",
  "/assets/productos/c76b9747-5434-47c8-91b9-4a365a603c84/95118f8a66500b03.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/2785cc6aeab4b6b6.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/3d2c32f2c47347ac.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/558178a133edda22.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/731bac825158e83f.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/8feab5dd6b611ae0.webp",
  "/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/e0e0cf0393d94546.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/2e0657879d755fd8.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/5e6a0380a2ddc581.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/9624c35cbc58d1cd.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/a28b075fffeb0021.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/b29c5f12ff3d1103.webp",
  "/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/df0d603bc57f8f0b.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/05473a8325a5d911.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/22a861a33fa1b31a.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/23d72749af8b8005.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/4bbe9364b21e33e3.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/5d12c5ceaa3cc2d2.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/a091dc439ce15401.webp",
  "/assets/productos/da69399b-1e98-4a42-854b-2151367993f9/f3027089a6654f83.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/4444fe97f3fbe6da.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/4f4ea3de3b903f44.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/5e6a505238c04378.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/9665cdfe075e7f97.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/a14f6c64cd79d5d2.webp",
  "/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/e7464d71c9601561.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/14c1931a52bafbee.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/5583e65f92bd4a9d.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/5c4694fc567b512c.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/8c27f78756262b76.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/b705d8dcc44cf39c.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/f372240f0d557b99.webp",
  "/assets/productos/e439b505-22e1-4ad8-bddf-98d7fd66a168/fd597b81750bd515.webp",
  "/assets/productos/eda4d119-9fc8-4df5-ac73-372e6d1d1baf/bccc34e51d5c583e.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/027faa7b1b9e857a.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/1ba7e7c986283370.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/231d81178eb43978.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/7fc010ad2e025b5d.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/91eca963445c1bd5.webp",
  "/assets/productos/f02b5340-3231-42ed-a806-a5db416e2be0/c94f7af4943774f9.webp",
  "/assets/productos/f058a8ab-d068-4c34-a601-3e74d92abae6/3e32b2111d5930e7.webp",
  "/assets/productos/f713c25f-33aa-4dce-b514-65dd5dc0845e/db0dbf2e1e61677f.webp",
  "/assets/productos/fb60c8ae-9843-4905-b6b9-c0fce6a2977c/9372694817f9a87a.webp",
  "/assets/productos/fe8fd323-f3b9-47d1-8739-d55884e592c9/b94f901d677c9098.webp"
]);
  for(const path of [...discardedProductPhotos]){const marker='/assets/productos/';const index=path.indexOf(marker);if(index>=0)discardedProductPhotos.add('/storage/v1/object/public/jimport-product-images/'+path.slice(index+marker.length));}
  const photoAliases={
  "https://jimport-web.vercel.app/assets/productos/0b5b48d9-5d59-4da8-b410-c35608e3edb7/e49d0070f57e669f.webp": "46dd63e17a43c49d90d38a01dc2902a97898406872ab3dc4c460d3e80fd940df",
  "https://jimport-web.vercel.app/assets/productos/1d8d7320-dcbe-4a43-a5ab-e71b2a780181/d42a1073a0ac6e6b.webp": "db5b7923a9f7d6c49dd04b4b021385d76654c285b59d30635ef3a255efcddbff",
  "https://jimport-web.vercel.app/assets/productos/a8a213c9-0d8f-499c-af41-a4a80de129f3/d5d625a25fc775d7.webp": "4cd8914bdef1058173b4af0ddb442f414f39833ee05702df57f170730311f3da",
  "https://jimport-web.vercel.app/assets/productos/0a0f5120-f25e-462f-83b5-340ee0b83aa6/eb2a3e869615c29e.webp": "1ed35b5a7e8bee1bfe8b52eb5ce5ef2a1f56523a82c23e0bfe6dc633fe664faa",
  "https://jimport-web.vercel.app/assets/productos/52cc861e-29cf-4940-b05f-557af92c2232/22266c4fd3631c29.webp": "7746c6fd07283fd0ea8e1b24289bd756d123aad7f87d3891d58869cd0b7d902c",
  "https://jimport-web.vercel.app/assets/productos/ff25e01b-7bfc-4497-9230-fe6366027b5f/be69855dedaa1deb.webp": "726f4a656dd48f32aebe1983c279bb63718aac395783193c895dc99423be57ad",
  "https://jimport-web.vercel.app/assets/productos/618e38ea-9fdb-49dd-8221-de7c6df6508d/1d3e41b3148e866b.webp": "010da2139a1c114ea9849325092bbbbd65bd0de7b8b905c9122cc9819fb970cb",
  "https://jimport-web.vercel.app/assets/productos/6ea87305-1702-4452-8eec-6085b3ef48bb/855a1f116ddebf4e.webp": "7ae6ae4032b45fd6c2ba2add42c462ce5a713b0efac9dade7687c3009cde7cfc",
  "https://jimport-web.vercel.app/assets/productos/35452a96-f496-4724-9e43-4172c01d9fcf/c72c5b1d8dfd3d48.webp": "caeab80019cf007a971bde7ffb756bd18f72e357e5cb27e5517d37d93026a8ea",
  "https://jimport-web.vercel.app/assets/productos/98c22439-b634-41ff-bed1-c527f5c99093/43ef8bfd1fd646b0.webp": "472afd6e8b02ad652e2f314f8767777678b58540c8d544f9fe01437dda80136e",
  "https://jimport-web.vercel.app/assets/productos/7b08ac82-67d2-48e0-aec1-30c035a4afb0/f44706958deff077.webp": "f57b403f01b030ebcd6247ca08479175ec08d29de75585ab7bf5b05ea0942125",
  "https://jimport-web.vercel.app/assets/productos/98243a60-e51a-4546-8fb6-f06b26293a9b/69312ff60364d4c1.webp": "c8b684be346a3c9163f5f6c013bad0a8a2e531584998ea4e9413d9b6cb735bc0",
  "https://jimport-web.vercel.app/assets/productos/3f8f8c13-9424-4ccd-84b2-58b4f3672562/c3eb0777c8ccf1d2.webp": "d70a41810e5c47ae9e72ca01f3187967cf471f623de1ec6b7e1a72c47c6e7fa4",
  "https://jimport-web.vercel.app/assets/productos/418eccf0-0799-457e-bd81-58f57b6de7e4/7d1c4ab8c9335c55.webp": "da5f6cb4c2da99c0f7b66b47cb96247f202146cb587e0ef5c044c17d3d5e8ef9",
  "https://jimport-web.vercel.app/assets/productos/8f4ee625-cb3e-41f5-9489-103892a232ac/8de364d91db166b3.webp": "193c7e7026ad7d3502370b853b84a110adcc392479a7f949d7ca5db275a91df9",
  "https://jimport-web.vercel.app/assets/productos/52cf1a22-3949-47d8-9e4d-ae12c29e1f46/54a9714eff476478.webp": "561464ab7ba20ac8da9a0dd9e6803a000502876e54a6f39c38d5c531ace88d8d",
  "https://jimport-web.vercel.app/assets/productos/b8932e6c-a67d-4469-90a3-fbbbdc53c5e8/13113de88e6bca47.webp": "8b0d7dd407ca4e105c0796bab39c961625bc4872e1d6db8461aa7ad9c5dc2f64",
  "https://jimport-web.vercel.app/assets/productos/d67569f7-899d-4bd9-9831-55e7e5f1bf77/ebdcfaa0c94c6c18.webp": "e0e588331791928ed7e540bb7341d4a1537f90ab63c4078acb5f03c6e085d006",
  "https://jimport-web.vercel.app/assets/productos/bf0f4744-58ba-49c9-9b11-be60a252a246/2d191b75a2b27af8.webp": "0887799a74435cfad905898901d86e7cb2a6769bac317231449e7827ebf09e19",
  "https://jimport-web.vercel.app/assets/productos/d85a046d-b907-44cd-96c6-c71d95bfb480/8aef407fe3933504.webp": "724bfdc3b4b00f1b8a18f948dc58e28549e3b059ddfcf2737a48bcc22d097431",
  "https://jimport-web.vercel.app/assets/productos/3934beba-4ddd-4fee-bd51-363a114cdd23/5738256f4f5ead54.webp": "568b44fb5af5833db409d1de7bacb953d2ff552c5bd40a0e9737fecc8cbea8f7",
  "https://jimport-web.vercel.app/assets/productos/1dc3c496-f336-4dce-b491-0d3da54e297f/d9f67165bd45dd51.webp": "cfe90566b295df23160b672e8a90dbb126871ac1ad981e0f8907761b9243c4bf",
  "https://jimport-web.vercel.app/assets/productos/c6a5fb2f-0ee9-4f6c-85bc-82e5e6552038/1b6bc439e18512f9.webp": "e3b22c19cb3dec3ef1d3d965625dcbef4da37c68eca9ca7a99c88551eca29eda",
  "https://jimport-web.vercel.app/assets/productos/53ed89eb-1060-452b-94ec-2f446ead31c4/811b4248109da90a.webp": "8f25ec256356099b2a04af5565ae41799e26d80d81d869b3856049de391b4221",
  "https://jimport-web.vercel.app/assets/productos/9ab3e4a3-5333-495b-81f7-5ffd285a741b/72745315caae2285.webp": "e4d91106c0673320e53090b85151052ddf59fe1cd89e413a09c85411ac9f301f",
  "https://jimport-web.vercel.app/assets/productos/793a3f37-f1c1-440a-be23-b0f85cf57b04/1ce4974c18df0aaa.webp": "5d2631a607dd536bdf983bf568c970537b081a76d3568195a317bc6c3474ab7d",
  "https://jimport-web.vercel.app/assets/productos/170011d7-41fa-4b86-a489-5e5d9a1c8991/0d3a20bd3142e6f2.webp": "fee34e6ce48dee1028410fb66a59258b1b7f41df9cdcedf9d7cb3498fb16318e",
  "https://jimport-web.vercel.app/assets/productos/1444e0b6-8858-4155-a7d0-83988fb9e697/aba285e6b04fbb6f.webp": "5213d0826a6a61a5fa5d97fbd73447a16bd5e64dead3c07c00f661c227b88ab9",
  "https://jimport-web.vercel.app/assets/productos/ff4f585d-cccf-479b-b4f2-2781b5a394c4/a0164c3b56a65348.webp": "a771bc538c2368d54be18d964f0365bcf7b797f208e2f27b55b523b084ec04b0",
  "https://jimport-web.vercel.app/assets/productos/2668c986-34dc-4df4-9189-ffa335d9187c/5e33b2c5e220db1c.webp": "1f57fb60f3759918613abd85d52b74b256e63379873e2a0beba4b4e4e62e9396",
  "https://jimport-web.vercel.app/assets/productos/323c5b43-ec43-446b-95f9-c473d2a68286/f0a22d293b369112.webp": "9f0da28839440147bdad392f5d09a50f4b6921d9dba696e4b01645324a58b127",
  "https://jimport-web.vercel.app/assets/productos/b2cedaad-aa17-43e3-9667-2ead7af3ed23/fb1a5ab9a76ae097.webp": "35d30a6569576046336a79cb6ea3783b9c475ba22d408c0f1f0a2d7d10086321",
  "https://jimport-web.vercel.app/assets/productos/a03f8b59-11d1-4241-9c55-d27a77aa98a4/d494a24efad2c21d.webp": "194c0be77f874a082096f3699de543597890be2a4ba60f3f0b3062b65cd3956a",
  "https://jimport-web.vercel.app/assets/productos/a0fca570-3ed9-423a-8f6b-9b439b7bcf50/5aaaa2b0bde29cc7.webp": "747be66bb54edd7a1fa387a95ea6fd905cacce13230481ac40f498642af6e26d",
  "https://jimport-web.vercel.app/assets/productos/eda4d119-9fc8-4df5-ac73-372e6d1d1baf/00116f7023c8f378.webp": "5a41986531acc089debaf10e3f849859beba9eec9b2e0c375bde5c4699fddc71",
  "https://jimport-web.vercel.app/assets/productos/e0933a65-22e2-4e63-8209-ace3e6a47f20/6234d481f7e48eba.webp": "89c3b0acb48b32f45de0cfc500919e585dd0de6ff4e700d0f3bd09c5d77eda69",
  "https://jimport-web.vercel.app/assets/productos/7d2b6d9d-d21b-4a14-a436-3569120e6d93/517c0d366e931ff9.webp": "a9d5de60fb5ea0a8d73c4e500a7ef8d348eb2e629a745b080889b777378f1952",
  "https://jimport-web.vercel.app/assets/productos/7e66e7f3-0b9d-4070-a011-e2067c93dfb7/67efd21cd936dd18.webp": "39b21318a4c816913fa176c6a49c1a4ce5cf408bf7724185f22f3c8ef21a5cc2",
  "https://jimport-web.vercel.app/assets/productos/b6c24ea5-56b5-466b-961b-7101523e3f26/55bc817f1a2dd4ee.webp": "d2ab024bb098e742a81d73bd43c81c9f595690e7c4dcccb6778804f1cff4e0d7",
  "https://jimport-web.vercel.app/assets/productos/a4243bfb-928a-4b21-b206-9a1267fbb03e/672630c2cd8a60eb.webp": "754ba5b83ae54e74bab7ced170054ad25e8d0313998df398f02376d7a81967f1",
  "https://jimport-web.vercel.app/assets/productos/04e97f94-4e9b-4a0e-828c-251b0eb96ce9/ea2ebed4aa3aab60.webp": "7fb2629244b8d3c43c311c5a0b9b8cc347d129f5b3313101d40177f3e720089c",
  "https://jimport-web.vercel.app/assets/productos/cc66d816-e971-4413-ae9b-b66601ad6a6a/3f6bc32956d11916.webp": "477a5331ff0d9a8e23e1e17df9839fc4c94bd2420aac410065e058b6bb5d06b5",
  "https://jimport-web.vercel.app/assets/productos/ce287cb5-1776-4de1-866c-28f627f91d34/d6e0c8b9972b1a8e.webp": "35848bd52cb96cbb79feab723980c5f3ddfcc7bbceb6ffff5e20f7b3d7fcad64",
  "https://jimport-web.vercel.app/assets/productos/f1391ffa-bf06-460d-be37-2efa9ccd1b73/56a7092b519f49e1.webp": "aa042bbc2b94e1e9d1df4c472cf1d029d219a34be325fdb7a42f14f09611510b",
  "https://jimport-web.vercel.app/assets/productos/1609292c-421c-44a1-b81c-6ed8a329846f/a82475960d6b6b4e.webp": "25c77dd323f378911de3716c61b8b6f477e0394c99e681c3efc6996001e21fc3",
  "https://jimport-web.vercel.app/assets/productos/fa999dcc-defd-4379-a1b6-1eeb72756108/cc2b6197b85ec877.webp": "6fe5318f266acdc6f3146746a04b1496ab4c2909a9cccb3424fbc37f821b49f9",
  "https://jimport-web.vercel.app/assets/productos/148e0567-332b-475c-b613-bc4b7cc65ea3/1dbf64783680760c.webp": "fcf4f311d1e64ccba41dfb98b63af4eb1825c5b49a9ba3c0e1e6f377d9ea70d4",
  "https://jimport-web.vercel.app/assets/productos/123b6847-7ec2-414e-89d4-617bf4b73260/760cd68736ea5d70.webp": "3e15119ad0ddec44d55e69283c7a669aadc12e57cf541cb6e1bd0e6218b02b8c",
  "https://jimport-web.vercel.app/assets/productos/be6bc73d-3036-4bdb-9511-54f9bf030b2c/a533aeeab1d276a4.webp": "aefae1b1a4ea683fbb86c43ffc37acef8d558d78db888de69922e0cc77ed2eb0",
  "https://jimport-web.vercel.app/assets/productos/46230ff1-f6db-4c89-8e0c-8a3960fb1ea5/c90635e4b1194aee.webp": "151ba8400e46326c73fd66eff0ac07cf754fad5028bd6f36a8f0e0ccbb6dad24",
  "https://jimport-web.vercel.app/assets/productos/5423fc77-ae37-4bff-89b6-87c09553babe/80585fa1d2ec6fd5.webp": "a5a7f90e47d27671725c09470297bf8f328b00b84eb159c3c6e8a854cd23f054",
  "https://jimport-web.vercel.app/assets/productos/d989d7ea-6bda-44fd-8b1b-ca6dbae890e6/de21682591f07cf5.webp": "149db6ffd665a7eaf9b8401f327d80114fe8199750bffbc6822038d7a5fe2ca3",
  "https://jimport-web.vercel.app/assets/productos/f058a8ab-d068-4c34-a601-3e74d92abae6/22f28ee0ef3c41e2.webp": "90d40262a7f005f88d15b9aa6e78693eebdd5fa700598f06b3c1e3462e4b25ea",
  "https://jimport-web.vercel.app/assets/productos/8dacc8a1-44f7-4a6d-900c-17fa2ae12570/91e1390ee9313b8b.webp": "73289dcd81e9617028cdb9541abd551e5d920ae14b74502a1c7d1c76fc9f55c4",
  "https://jimport-web.vercel.app/assets/productos/555bcdb3-d5b0-4b78-b052-76c1b6634997/15f39f90aeaa0218.webp": "eede2c312614dd16ae2ca31dbd815e87b88e83d9822e71b63e0a4342f822861d",
  "https://jimport-web.vercel.app/assets/productos/d5ddb682-7df8-4661-8570-f159e6068624/86fd2409b9e53c57.webp": "68375e15431114b3de81c9f861c54e9ebeff9361acf11212197290f9c412b2aa",
  "https://jimport-web.vercel.app/assets/productos/5560da62-1124-4b5b-8d49-8d2e1b7e11df/c661ae74e4291048.webp": "c939e9d60afd9a761ec27d5869255f35f92e858e9ac24c935196b5748d8af582",
  "https://jimport-web.vercel.app/assets/productos/0298ee11-b5f2-4be0-97f7-4983c7512b91/7b3d6b077c64e33f.webp": "36be0fc17b5fcd30ba53c8a43d26abede89bd678214fb8d1fe62147e84366cbb",
  "https://jimport-web.vercel.app/assets/productos/4a01418f-1370-41cc-b41c-a5b1c73bfa33/fac211691f4338cb.webp": "bae54716dd6d03d3c8c6e924e5f2dc4c5a162067dfcf458c7af6ea3a6a84e051",
  "https://ae-pic-a1.aliexpress-media.com/kf/S7ed24abb98d04cc0bb147942029df60fU.jpg": "36be0fc17b5fcd30ba53c8a43d26abede89bd678214fb8d1fe62147e84366cbb",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS0qP8BUYkSweS7JUCOa2hcQS29t0ItoEzjwBojxViiPY0Td7I6obpxF6s&s=10": "7fb2629244b8d3c43c311c5a0b9b8cc347d129f5b3313101d40177f3e720089c",
  "https://ik.imagekit.io/intercompras/images/product/UGREEN_85351_260918132802.jpg": "1ed35b5a7e8bee1bfe8b52eb5ce5ef2a1f56523a82c23e0bfe6dc633fe664faa",
  "https://static.wixstatic.com/media/ebc592_1af3f1da82f4441f9a7b3895c3692fe7~mv2.png/v1/fill/w_560,h_560,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/ebc592_1af3f1da82f4441f9a7b3895c3692fe7~mv2.png": "46dd63e17a43c49d90d38a01dc2902a97898406872ab3dc4c460d3e80fd940df",
  "https://cdn.shopify.com/s/files/1/1161/3498/files/UgreenPowerBankBateriaExternaCargaRapidaUSBC_USBA20_000mAh145W_55992B_1.jpg?v=1778876274": "3e15119ad0ddec44d55e69283c7a669aadc12e57cf541cb6e1bd0e6218b02b8c",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQC9bVbElX0-op26l8NK-fx08_BkjzeKI5zGstz7yiolg&s=10": "5213d0826a6a61a5fa5d97fbd73447a16bd5e64dead3c07c00f661c227b88ab9",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSXo3AdyqrGWzJHygjquCrwQDbZeTYtGm9uhVj_qbaxsDEHOKkyGCOGvPQ&s=10": "fcf4f311d1e64ccba41dfb98b63af4eb1825c5b49a9ba3c0e1e6f377d9ea70d4",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRm45Z-qIa9GHVddtfOcjlcHoMbr44BTFnXcn71-eEPARO3-q1mccUlrGIi&s=10": "25c77dd323f378911de3716c61b8b6f477e0394c99e681c3efc6996001e21fc3",
  "https://tecnomarket.ec/cdn/shop/files/Clipboard_25_05df4d9a-22f4-41fc-acd5-3ccb3bf73aff.jpg?v=1781909312&width=1214": "fee34e6ce48dee1028410fb66a59258b1b7f41df9cdcedf9d7cb3498fb16318e",
  "https://lavictoria.ec/wp-content/uploads/2025/02/CARGADOR-DE-PARED-65W-2-USB-C-1-USB-A-08-03-065-CD361-UGREEN-2.jpg": "db5b7923a9f7d6c49dd04b4b021385d76654c285b59d30635ef3a255efcddbff",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnY5Rk4rQatJYeGPddRT4kAu9qUqqW_F26MFaI0hTHWWcBgYCOqJ14E5o&s=10": "cfe90566b295df23160b672e8a90dbb126871ac1ad981e0f8907761b9243c4bf",
  "https://static.wixstatic.com/media/ebc592_3d71aa84faaf4fd9b4c7fe404bd36d1d~mv2.jpg/v1/fill/w_560,h_559,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/ebc592_3d71aa84faaf4fd9b4c7fe404bd36d1d~mv2.jpg": "1f57fb60f3759918613abd85d52b74b256e63379873e2a0beba4b4e4e62e9396",
  "https://http2.mlstatic.com/D_NQ_NP_713258-MEC109236306026_042026-O.webp": "9f0da28839440147bdad392f5d09a50f4b6921d9dba696e4b01645324a58b127",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQPs4wyGyYQZxJ95hDJRM0iZkT2RuEgBhC7BPRKixxcZw&s=10": "caeab80019cf007a971bde7ffb756bd18f72e357e5cb27e5517d37d93026a8ea",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4f9RE9GEg9YFxW_Z9-IrqxMkJtEjIx_mE5mvLU8vgyAa19jkLdD5Gzm2i&s=10": "568b44fb5af5833db409d1de7bacb953d2ff552c5bd40a0e9737fecc8cbea8f7",
  "https://nanotech-market.com/wp-content/uploads/2026/06/Diseno-sin-titulo-2026-02-25T101711.133-1.png": "d70a41810e5c47ae9e72ca01f3187967cf471f623de1ec6b7e1a72c47c6e7fa4",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQedRV2N0YnarBCObBQsw2fcs9NMm2M-zUXGUMO-kobkXJbXA7iHS2ep2k&s=10": "da5f6cb4c2da99c0f7b66b47cb96247f202146cb587e0ef5c044c17d3d5e8ef9",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRkKGlRakX6ylTy5haZafT0316KVVma5oFzIbyTuf6ndGCJHvj1KwrKktA&s=10": "151ba8400e46326c73fd66eff0ac07cf754fad5028bd6f36a8f0e0ccbb6dad24",
  "https://ugreen.lk/wp-content/uploads/2026/02/UGREEN-10000mAh-20W-Magnetic-Wireless-Power-Bank--Space-Gray-PB561-25919-1-Year-Warranty-ugreenlk_-2.webp": "bae54716dd6d03d3c8c6e924e5f2dc4c5a162067dfcf458c7af6ea3a6a84e051",
  "https://static.wixstatic.com/media/ebc592_358960f500e04b6090d0b01f4e782d2d~mv2.webp/v1/fill/w_980,h_980,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/ebc592_358960f500e04b6090d0b01f4e782d2d~mv2.webp": "7746c6fd07283fd0ea8e1b24289bd756d123aad7f87d3891d58869cd0b7d902c",
  "https://m.media-amazon.com/images/I/51Z2Q5StKZL._AC_SY741_.jpg": "561464ab7ba20ac8da9a0dd9e6803a000502876e54a6f39c38d5c531ace88d8d",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAXlSQUtUqAkcSb48TVNaO7dJcqHB2RS32_Kb-KnSN9DWSvP-3BnjUV8Gj&s=10": "8f25ec256356099b2a04af5565ae41799e26d80d81d869b3856049de391b4221",
  "https://b4473592.assetcdn.net/2.0/4473592/wp-content/uploads/2026/06/BUSCADOR-INTELIGENTE-CM816-45297-UGREEN-1-600x600.jpg?lossy=2&strip=1&webp=1": "a5a7f90e47d27671725c09470297bf8f328b00b84eb159c3c6e8a854cd23f054",
  "https://m.media-amazon.com/images/I/61uU9CZyXOL.jpg": "eede2c312614dd16ae2ca31dbd815e87b88e83d9822e71b63e0a4342f822861d",
  "https://nanotech-market.com/wp-content/uploads/2025/10/NANOTECH-PRODUCT-48.png": "c939e9d60afd9a761ec27d5869255f35f92e858e9ac24c935196b5748d8af582",
  "https://macrowork.pe/publico/img_data/conector-de-red-plug-cat-6-rj45-8p8c-paq-x100-ugreen-nw120-60558-1.webp": "010da2139a1c114ea9849325092bbbbd65bd0de7b8b905c9122cc9819fb970cb",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYX2Xt5Wwtx2plOTm4nMSrC2AabeFojrHWiWzr5bo2jIZuUbDjzLQwCNQA&s=10": "7ae6ae4032b45fd6c2ba2add42c462ce5a713b0efac9dade7687c3009cde7cfc",
  "https://maxxicomp.com/8281-large_default/teclado-mecanico-60-marvo-saber-61-kg933g-sp-negro-mech-usb-rgb.jpg": "5d2631a607dd536bdf983bf568c970537b081a76d3568195a317bc6c3474ab7d",
  "https://nanotech-market.com/wp-content/uploads/2024/11/NomadaWare_ugreen_nexode_rg_30w_usb_c_gan_charger_blue-1-1.webp": "f57b403f01b030ebcd6247ca08479175ec08d29de75585ab7bf5b05ea0942125",
  "https://tecnomarket.ec/cdn/shop/files/61nfEYBhrcL._AC_SL1500.jpg?v=1788371302&width=1214": "a9d5de60fb5ea0a8d73c4e500a7ef8d348eb2e629a745b080889b777378f1952",
  "https://mustafacomputers.pk/cdn/shop/files/ugreen-nexode-power-bank-25000mah-200w-672523.jpg?v=1779448010": "39b21318a4c816913fa176c6a49c1a4ce5cf408bf7724185f22f3c8ef21a5cc2",
  "https://gadgetmelody.com/wp-content/uploads/2025/12/anker-nano-45w-gan-fast-charger-a121d-smart-display-white.webp": "73289dcd81e9617028cdb9541abd551e5d920ae14b74502a1c7d1c76fc9f55c4",
  "https://store.telalca.com/wp-content/uploads/2025/11/cargador-anker.jpg": "193c7e7026ad7d3502370b853b84a110adcc392479a7f949d7ca5db275a91df9",
  "https://tecnogame.ec/wp-content/uploads/2020/08/Xtrike-Me-GK-989.jpg.webp": "c8b684be346a3c9163f5f6c013bad0a8a2e531584998ea4e9413d9b6cb735bc0",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFxcHwHMHk8q4an1VYzraNY5kQBzu-8bBSB8x_p1QHvV4hrL4S1nuue5Y&s=10": "472afd6e8b02ad652e2f314f8767777678b58540c8d544f9fe01437dda80136e",
  "https://www.ugreenindia.com/cdn/shop/files/25157_01.jpg?v=1763833760&width=1214": "e4d91106c0673320e53090b85151052ddf59fe1cd89e413a09c85411ac9f301f",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ5sZ-9RcF_vvQ_7Dyie-EIE6DytSK2DlXFmEpdj03EXE38h0xflz01hmI&s=10": "194c0be77f874a082096f3699de543597890be2a4ba60f3f0b3062b65cd3956a",
  "https://http2.mlstatic.com/D_NQ_NP_691380-MEC116636432884_092026-O.webp": "747be66bb54edd7a1fa387a95ea6fd905cacce13230481ac40f498642af6e26d",
  "https://http2.mlstatic.com/D_NQ_NP_2X_900627-MLA99443945864_112025-F.webp": "754ba5b83ae54e74bab7ced170054ad25e8d0313998df398f02376d7a81967f1",
  "https://m.media-amazon.com/images/I/61Sx3b93TrL._SY1000_.jpg": "4cd8914bdef1058173b4af0ddb442f414f39833ee05702df57f170730311f3da",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR9iQXiFxdU8ZBTIwcTkC8tEfshpJgbGk0K5um41uJNRy1Ou_EGf8CQh8gu&s=10": "35d30a6569576046336a79cb6ea3783b9c475ba22d408c0f1f0a2d7d10086321",
  "https://acp-tecnopolis.com/wp-content/uploads/2026/10/UGREEN-US286.jpg": "d2ab024bb098e742a81d73bd43c81c9f595690e7c4dcccb6778804f1cff4e0d7",
  "https://www.ugreenindia.com/cdn/shop/files/11202.jpg?v=1790149446&width=1500": "8b0d7dd407ca4e105c0796bab39c961625bc4872e1d6db8461aa7ad9c5dc2f64",
  "https://m.media-amazon.com/images/I/71X958n3iYL._AC_SL1500_.jpg": "aefae1b1a4ea683fbb86c43ffc37acef8d558d78db888de69922e0cc77ed2eb0",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_8HsrM3M8HZ9CtwhxxHIlYBwqP4D3eKeSKCtLMmniH_O3OkXRl4IGnm8&s=10": "0887799a74435cfad905898901d86e7cb2a6769bac317231449e7827ebf09e19",
  "https://m.media-amazon.com/images/I/6132m-fHnjL._AC_SL1500_.jpg": "e3b22c19cb3dec3ef1d3d965625dcbef4da37c68eca9ca7a99c88551eca29eda",
  "https://i.ebayimg.com/images/g/qbsAAeSw90VpZVDF/s-l1200.jpg": "477a5331ff0d9a8e23e1e17df9839fc4c94bd2420aac410065e058b6bb5d06b5",
  "https://www.ugreen.com/cdn/shop/files/61iFYHpchmL_2048x2048.jpg?v=1765189983&width=1445": "35848bd52cb96cbb79feab723980c5f3ddfcc7bbceb6ffff5e20f7b3d7fcad64",
  "https://cdn.shopify.com/s/files/1/1161/3498/files/UgreenHubUSB3.0Ultradelgado5en15GbpsCM219_50985.jpg?v=1771870841": "68375e15431114b3de81c9f861c54e9ebeff9361acf11212197290f9c412b2aa",
  "https://m.media-amazon.com/images/I/51rqZkrsvPL._AC_UF1000,1000_QL80_.jpg": "e0e588331791928ed7e540bb7341d4a1537f90ab63c4078acb5f03c6e085d006",
  "https://ugreen.lk/wp-content/uploads/2025/10/UGREEN-HiTune-S3-True-Wireless-Earbuds-Black-WS209-45785-Ugreenlk-1-e1789400132670.webp": "724bfdc3b4b00f1b8a18f948dc58e28549e3b059ddfcf2737a48bcc22d097431",
  "https://mmstoreperu.com/cdn/shop/files/CARGADORUGREENUNORGX68845514B_3xTIPO-C_USB_100W_1024x.png?v=1789678914": "149db6ffd665a7eaf9b8401f327d80114fe8199750bffbc6822038d7a5fe2ca3",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsCOmRMEBiP6cghfzW-gXs6SVkQT3fU6JRIvt_Ara8Svws9rVDvIugyE-D&s=10": "89c3b0acb48b32f45de0cfc500919e585dd0de6ff4e700d0f3bd09c5d77eda69",
  "https://cdn.shopify.com/s/files/1/0581/3780/4899/files/65764_01.jpg?width=600": "5a41986531acc089debaf10e3f849859beba9eec9b2e0c375bde5c4699fddc71",
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-OI8Yl6foKVMmSy4gpMqfrIB-p-PvuOQJ_bFwpSUAYqxmVZ6JM-Jtfxg&s=10": "90d40262a7f005f88d15b9aa6e78693eebdd5fa700598f06b3c1e3462e4b25ea",
  "https://www.achorao.com/cdn/shop/files/cm570portada.webp?v=1792533022": "aa042bbc2b94e1e9d1df4c472cf1d029d219a34be325fdb7a42f14f09611510b",
  "https://i0.wp.com/ugreen.com.co/wp-content/uploads/2025/02/Diseno-sin-titulo-12.png?fit=1080%2C1080&ssl=1": "6fe5318f266acdc6f3146746a04b1496ab4c2909a9cccb3424fbc37f821b49f9",
  "https://storage.googleapis.com/catalog-pictures-carrefour-es/catalog/pictures/hd_510x_/6957303878895_1.jpg": "726f4a656dd48f32aebe1983c279bb63718aac395783193c895dc99423be57ad",
  "https://tecnomarket.ec/cdn/shop/files/UGREENUno100WCablePurpura1Metro.webp?v=1785217389&width=1214": "a771bc538c2368d54be18d964f0365bcf7b797f208e2f27b55b523b084ec04b0"
};

  function photoKey(url){
    return photoAliases[url]||url;
  }

  function productGallery(p){
    const extras=Array.isArray(p.gallery_images)?p.gallery_images:(Array.isArray(p.images)?p.images:[]);
    const unique=new Map();
    for(const value of [p.image_url,...extras]){
      const url=visualImage(value);
      if(!url||!url.startsWith('http'))continue;
      const key=photoKey(url);
      if(!unique.has(key))unique.set(key,url);
    }
    return [...unique.values()].slice(0,12);
  }
  // SEO por producto: cada ficha tiene una URL compartible e indexable.
  const homeTitle='JIMPORT Ecuador | UGREEN y Anker en Latacunga';
  const homeDescription='JIMPORT Latacunga, Ecuador: cargadores rápidos USB-C, cables, audífonos, power banks y accesorios UGREEN y Anker. Consulta precios y disponibilidad por WhatsApp.';
  const homeUrl='https://jimport-web.vercel.app/';
  const homeImage=homeUrl+'assets/logo-google.png';
  function setOpenGraph(name,value){const meta=document.querySelector(`meta[property="og:${name}"]`);if(meta)meta.content=value;}
  function setCanonical(url){
    let link=document.querySelector('link[rel="canonical"]');
    if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);}
    link.href=url;
  }
  function setProductSEO(p){
    const name=String(p.name||'Producto JIMPORT');
    const brand=String(p.brand||'JIMPORT');
    const description=String(p.description||`${name}. Consulta disponibilidad y asesoría en JIMPORT, Latacunga, Ecuador.`).replace(/\s+/g,' ').slice(0,300);
    document.title=`${name} | ${brand} | JIMPORT Ecuador`;
    const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=description;
    const url=new URL(homeUrl);url.searchParams.set('producto',String(p.id));
    setCanonical(url.toString());
    setOpenGraph('type','product');setOpenGraph('title',document.title);setOpenGraph('description',description);setOpenGraph('url',url.toString());setOpenGraph('image',/^https?:\/\//i.test(p.image_url||'')?p.image_url:homeImage);
    let schema=document.getElementById('jimportProductSchema');
    if(!schema){schema=document.createElement('script');schema.id='jimportProductSchema';schema.type='application/ld+json';document.head.appendChild(schema);}
    const data={'@context':'https://schema.org','@type':'Product','name':name,'brand':{'@type':'Brand','name':brand},'description':description,'url':url.toString()};
    if(p.image_url&&/^https?:\/\//i.test(p.image_url))data.image=[p.image_url];
    if(p.sku)data.sku=String(p.sku);
    const price=Number(displayPrice(p));
    const stock=String(p.stock||'').trim();
    if(Number.isFinite(price)&&price>0){
      data.offers={'@type':'Offer',url:url.toString(),price:price.toFixed(2),priceCurrency:String(cfg.CURRENCY||'USD').toUpperCase(),seller:{'@type':'Organization',name:'JIMPORT'}};
      if(/agot|sin stock/i.test(stock))data.offers.availability='https://schema.org/OutOfStock';
      else if(/^(en stock|disponible)$/i.test(stock))data.offers.availability='https://schema.org/InStock';
    }
    schema.textContent=JSON.stringify(data);
  }
  function restoreHomeSEO(){
    document.title=homeTitle;
    const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=homeDescription;
    setCanonical(homeUrl);
    setOpenGraph('type','website');setOpenGraph('title',homeTitle);setOpenGraph('description','Cargadores, cables, power banks y accesorios UGREEN y Anker en Latacunga, Ecuador. Consulta por WhatsApp.');setOpenGraph('url',homeUrl);setOpenGraph('image',homeImage);
    document.getElementById('jimportProductSchema')?.remove();
  }
  function openProductInfo(p, updateUrl=true){
    window.JPTrack?.("product",String(p.id));
    let dlg=document.getElementById('jimportProductInfoDialog');
    if(!dlg){
      dlg=document.createElement('dialog');dlg.id='jimportProductInfoDialog';dlg.className='jimport-product-dialog';document.body.appendChild(dlg);
      dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
      dlg.addEventListener('close',()=>{
        const url=new URL(window.location.href);
        if(url.searchParams.has('producto')){url.searchParams.delete('producto');history.replaceState({},'',url.pathname+url.search+url.hash);}
        restoreHomeSEO();
      });
    }
    if(updateUrl){
      const url=new URL(window.location.href);
      if(url.searchParams.get('producto')!==String(p.id)){url.searchParams.set('producto',String(p.id));history.pushState({jimportProductId:String(p.id)},'',url.pathname+url.search+url.hash);}
    }
    setProductSEO(p);
    document.getElementById('jimportSeoProduct')?.remove();
    dlg.dataset.currentProductId=String(p.id);
    dlg.dataset.weeklyOffer=String(!!p.__weeklyOffer);
    const priceBlock=productDialogPriceMarkup(p);
    const waPrice=whatsappProductPrice(p);
    const smart=smartProductCopy(p), gallery=productGallery(p);
    const galleryHtml=gallery.length?`<div class="jp-ai-gallery" aria-label="Fotografías del producto">${gallery.map((url,i)=>`<button type="button" class="jp-ai-photo ${i===0?'is-active':''}" data-gallery-index="${i}" aria-label="Ver fotografía ${i+1}"><img src="${esc(url)}" alt="${esc(p.name)} fotografía ${i+1}" loading="lazy" decoding="async"></button>`).join('')}</div>`:'<p class="jp-ai-no-photos">No hay fotografías adicionales registradas todavía.</p>';
    dlg.innerHTML=`<div class="jimport-dialog-head"><strong>Información del producto</strong><button type="button" aria-label="Cerrar características" class="jimport-dialog-close">✕</button></div><div class="jp-ai-main-photo">${gallery[0]?`<img id="jpAiMainPhoto" src="${esc(gallery[0])}" alt="${esc(p.name)}">`:'<div class="jp-ai-photo-empty">📦 Fotografía no disponible</div>'}</div>${galleryHtml}<h3><a href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></h3><p class="jimport-dialog-model">${esc(p.brand||'JIMPORT')} ${p.model?'· '+esc(p.model):''} ${p.category?'· '+esc(p.category):''}</p>${premiumDescription(p,gallery)||editorialProductMarkup(p,gallery)}${visualStory(p,gallery)}<div data-jp-current-price>${priceBlock}</div><button type="button" class="button jp-dialog-cart" id="jpDialogCart" ${/agot|sin stock/i.test(String(p.stock||''))?'disabled':''}>Añadir al carrito</button><a class="button" target="_blank" rel="noopener" href="${wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+waPrice+productPhoto(p))}">Consultar por WhatsApp ↗</a>`;
    const photo=dlg.querySelector('.jp-ai-main-photo'), thumbs=dlg.querySelector('.jp-ai-gallery'), heading=dlg.querySelector('h3'), model=dlg.querySelector('.jimport-dialog-model');
    decorateArrival(photo,p);const layout=document.createElement('div');layout.className='jp-detail-layout';const media=document.createElement('div');media.className='jp-detail-media';const info=document.createElement('div');info.className='jp-detail-info';photo.before(layout);layout.append(media,info);media.append(photo);if(thumbs)media.append(thumbs);info.append(heading,model);const stock=document.createElement('p');stock.className='jp-detail-stock';stock.textContent=/agot|sin stock/i.test(String(p.stock||''))?'Agotado':/lleg|pedido|próxim/i.test(String(p.stock||''))?'Próximamente / bajo consulta':/stock|disponib/i.test(String(p.stock||''))?'Disponible · confirma stock':'Consulta disponibilidad';info.append(stock);info.append(dlg.querySelector('[data-jp-current-price]'),dlg.querySelector('#jpDialogCart'),dlg.querySelector('a[href^="https://wa.me/"]'));const main=photo.querySelector('img');if(main){const zoom=document.createElement('button');zoom.type='button';zoom.className='jp-zoom';zoom.textContent='Ampliar fotografía';zoom.onclick=()=>{photo.classList.toggle('jp-zoomed');zoom.textContent=photo.classList.contains('jp-zoomed')?'Reducir fotografía':'Ampliar fotografía';};media.append(zoom);}
    dlg.querySelector('#jpDialogCart')?.addEventListener('click',e=>{if(window.JIMPORT_CART_ADD?.(String(p.id),1,!!p.__weeklyOffer))e.currentTarget.textContent='✓ Añadido al carrito';});
    dlg.querySelector('a[href^="https://wa.me/"]')?.addEventListener('click',async e=>{
      e.preventDefault();
      const tab=window.open('about:blank','_blank');
      try{
        await refreshPriceSettings();
        const link=wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p));
        if(tab) tab.location.replace(link); else window.location.href=link;
      }catch(error){if(tab)tab.close();alert('No se pudo confirmar el precio vigente. Intenta de nuevo para evitar enviar un precio equivocado.');}
    });
    // Galería accesible: miniaturas, navegación por teclado, gesto táctil y ampliación real.
    let galleryIndex=0, touchStartX=null;
    const mainImage=dlg.querySelector('#jpAiMainPhoto');
    const galleryButtons=[...dlg.querySelectorAll('[data-gallery-index]')];
    const showGalleryImage=(next)=>{
      if(!gallery.length||!mainImage)return;
      galleryIndex=(next+gallery.length)%gallery.length;
      mainImage.src=gallery[galleryIndex];
      mainImage.alt=`${p.name} · fotografía ${galleryIndex+1} de ${gallery.length}`;
      galleryButtons.forEach((button,i)=>{
        button.classList.toggle('is-active',i===galleryIndex);
        button.setAttribute('aria-current',i===galleryIndex?'true':'false');
      });
    };
    galleryButtons.forEach((btn,i)=>btn.addEventListener('click',()=>showGalleryImage(i)));
    if(photo&&gallery.length>1){
      const controls=document.createElement('div');controls.className='jp-gallery-controls';
      controls.innerHTML='<button type="button" class="jp-gallery-prev" aria-label="Fotografía anterior">‹</button><button type="button" class="jp-gallery-next" aria-label="Fotografía siguiente">›</button>';
      photo.append(controls);
      controls.querySelector('.jp-gallery-prev').addEventListener('click',()=>showGalleryImage(galleryIndex-1));
      controls.querySelector('.jp-gallery-next').addEventListener('click',()=>showGalleryImage(galleryIndex+1));
      photo.addEventListener('pointerdown',e=>{touchStartX=e.clientX;},{passive:true});
      photo.addEventListener('pointerup',e=>{if(touchStartX===null)return;const delta=e.clientX-touchStartX;touchStartX=null;if(Math.abs(delta)>45)showGalleryImage(galleryIndex+(delta<0?1:-1));},{passive:true});
      photo.addEventListener('pointercancel',()=>{touchStartX=null;});
      dlg.onkeydown=e=>{if(!dlg.open)return;if(e.key==='ArrowRight')showGalleryImage(galleryIndex+1);if(e.key==='ArrowLeft')showGalleryImage(galleryIndex-1);};
    }
    if(mainImage){
      mainImage.tabIndex=0;mainImage.setAttribute('role','button');mainImage.setAttribute('aria-label','Ampliar fotografía del producto');
      document.querySelectorAll('.jp-gallery-lightbox').forEach(el=>el.remove());
      const lightbox=document.createElement('dialog');lightbox.className='jp-gallery-lightbox';lightbox.innerHTML='<button type="button" class="jp-lightbox-close" aria-label="Cerrar ampliación">✕</button><button type="button" class="jp-lightbox-prev" aria-label="Anterior">‹</button><img alt=""><button type="button" class="jp-lightbox-next" aria-label="Siguiente">›</button>';
      document.body.append(lightbox);
      const lightboxImage=lightbox.querySelector('img');
      const openLightbox=()=>{lightboxImage.src=gallery[galleryIndex]||mainImage.src;lightboxImage.alt=mainImage.alt;if(!lightbox.open)lightbox.showModal();};
      mainImage.addEventListener('click',openLightbox);mainImage.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLightbox();}});
      lightbox.querySelector('.jp-lightbox-close').onclick=()=>lightbox.close();
      lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close();});
      const moveLightbox=step=>{showGalleryImage(galleryIndex+step);lightboxImage.src=gallery[galleryIndex];lightboxImage.alt=mainImage.alt;};
      lightbox.querySelector('.jp-lightbox-prev').onclick=()=>moveLightbox(-1);
      lightbox.querySelector('.jp-lightbox-next').onclick=()=>moveLightbox(1);
      dlg.addEventListener('close',()=>lightbox.remove(),{once:true});
      lightbox.querySelector('.jp-lightbox-prev').hidden=gallery.length<2;
      lightbox.querySelector('.jp-lightbox-next').hidden=gallery.length<2;
    }
    dlg.querySelector('.jimport-dialog-close').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();
    const share=document.createElement('button');share.type='button';share.className='button button-outline';share.textContent='Copiar enlace del producto';share.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?producto='+encodeURIComponent(p.id));share.textContent='Enlace copiado';}catch{share.textContent='Copia la dirección del navegador';}};dlg.append(share);


  }
  
let catalogPage=0, catalogFilterKey=null;
  const catalogPageSize=16;
  function catalogPagination(total, page, onChange){
    const nav=document.createElement('nav');nav.className='catalog-pagination';nav.setAttribute('aria-label','Páginas del catálogo');
    const pages=Math.ceil(total/catalogPageSize);if(pages<=1)return nav;
    nav.innerHTML=`<button type="button" ${page===0?'disabled':''}>‹ Anterior</button><span>Página ${page+1} de ${pages}</span><button type="button" ${page>=pages-1?'disabled':''}>Siguiente ›</button>`;
    const buttons=nav.querySelectorAll('button');buttons[0].onclick=()=>onChange(page-1);buttons[1].onclick=()=>onChange(page+1);return nav;
  }
  function renderDiscovery(list,categories){
    const tiles=document.getElementById('jpCategoryTiles');
    const icons={'accesorios para celulares':'<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M10 18h4"/>','teclados mecánicos':'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h1m4 0h1m4 0h1M6 13h1m4 0h1m4 0h1M8 16h8"/>','teclados mecanicos':'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h1m4 0h1m4 0h1M6 13h1m4 0h1m4 0h1M8 16h8"/>',perifericos:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v5"/>',varios:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9"/>',cargadores:'<path d="M9 3v5m6-5v5M7 8h10v3a5 5 0 0 1-5 5v5"/>',cables:'<path d="M5 3v5h4V3M7 8v5a4 4 0 0 0 8 0v-2h4V6h-4v5"/>',audio:'<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z"/>',hubs:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11h2m2 0h2m2 0h2"/>',microfonos:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>','power banks':'<rect x="3" y="6" width="17" height="12" rx="2"/><path d="M22 10v4m-10-5-3 4h5l-3 3"/>',todos:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
    if(tiles){
      const values=['',...categories], key=JSON.stringify(values);
      if(tiles.dataset.categoryKey!==key){
        tiles.dataset.categoryKey=key;tiles.replaceChildren();
        const track=document.createElement('div');track.className='jp-category-track';tiles.append(track);
        for(let copy=0;copy<3;copy++){
          const group=document.createElement('div');group.className='jp-category-group';track.append(group);
          for(const c of values){const b=document.createElement('button');b.type='button';b.dataset.category=c;
            b.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[norm(c)||'todos']||'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 10h16"/>'}</svg><span>${esc(c ? c.charAt(0).toUpperCase()+c.slice(1).toLocaleLowerCase('es') : 'Todos')}</span>`;
            if(copy!==1){b.tabIndex=-1;b.setAttribute('aria-hidden','true');}
            b.onclick=()=>{categoryFilter.value=c;search.value='';brandFilter.value='';catalogPage=0;render();requestAnimationFrame(()=>grid.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));};group.append(b);
          }
        }
        if(!tiles.dataset.loopReady){
          tiles.dataset.loopReady='1';let last=0,pos=0,previous=-1;
          const reduced=matchMedia('(prefers-reduced-motion: reduce)');
          function tick(now){
            const g=tiles.querySelector('.jp-category-group'), next=g?.nextElementSibling;
            const width=next?next.offsetLeft-g.offsetLeft:0;
            if(width>0 && width>tiles.clientWidth){
              let x=tiles.scrollLeft;
              if(x>=2*width)x-=width;else if(x<width*.25)x+=width;
              if(x!==previous)pos=x;
              if(!reduced.matches&&!document.hidden){pos+=Math.min(now-last,40)*.035;}
              if(pos>=2*width)pos-=width;
              tiles.scrollLeft=pos;previous=tiles.scrollLeft;
            }
            last=now;requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(()=>{const g=track.firstElementChild;if(g?.nextElementSibling)tiles.scrollLeft=g.nextElementSibling.offsetLeft-g.offsetLeft;});
      }
      tiles.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===categoryFilter.value)));
    }
    const box=document.getElementById('jpSuggestions');if(!box)return;
    box.hidden=!(document.activeElement===search&&search.value.trim()&&list.length);box.replaceChildren();
    if(!box.hidden)for(const p of list.slice(0,5)){const b=document.createElement('button');b.type='button';b.innerHTML=`${p.image_url?`<img src="${esc(p.image_url)}" alt="" loading="lazy" decoding="async">`:''}<span>${esc(p.name)}</span><strong>${displayPriceText(p)}</strong>`;b.onclick=()=>{box.hidden=true;openProductInfo(p);};box.append(b);}
  }
  function render() {
    const q=norm(search.value), currentBrand=brandFilter.value, currentCategory=categoryFilter?.value||"";
    const brands=[...new Map(products.map(p=>String(p.brand||"").trim()).filter(Boolean).map(b=>[norm(b),b.toLocaleUpperCase("es")])).values()].sort((a,b)=>a.localeCompare(b,"es"));
    brandFilter.innerHTML='<option value="">Todas las marcas</option>'+brands.map(b=>`<option value="${esc(b)}">${esc(b)}</option>`).join("");
    brandFilter.value=brands.find(b=>norm(b)===norm(currentBrand))||"";
    const categories=[...new Map([...products.map(p=>String(p.category||"VARIOS").trim()||"VARIOS"),...(window.JIMPORT_EXTRA_CATEGORIES||[])].map(c=>[norm(c),c])).values()].sort((a,b)=>a.localeCompare(b,"es"));
    if(categoryFilter){
      categoryFilter.innerHTML='<option value="">Todas las categorías</option>'+categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");
      categoryFilter.value=categories.find(c=>norm(c)===norm(currentCategory))||"";
    }
    const brand=brandFilter.value, category=categoryFilter?.value||"";
    const list=window.JIMPORT_SMART_SEARCH.rank(uniqueProducts(products.filter(p=>p.active!==false&&(q||!arrivalActive(p))&&(!brand||norm(p.brand)===norm(brand))&&(!category||norm(p.category||"VARIOS")===norm(category)))),q);
    renderDiscovery(list,categories);
    const filterKey=JSON.stringify([q,brand,category]);if(filterKey!==catalogFilterKey){catalogPage=0;catalogFilterKey=filterKey;}
    catalogPage=Math.min(catalogPage,Math.max(0,Math.ceil(list.length/catalogPageSize)-1));
    renderWeekly();renderArrivals();tickCampaign();
    renderShowcaseProducts();
    grid.classList.add("catalog-same-design");
    function filteredStatus(p){const raw=String(p.stock||"").toLowerCase().trim();if(raw.includes("agot")||raw.includes("sin stock"))return ["Agotado","out"];if(raw.includes("lleg")||raw.includes("próxim")||raw.includes("proxim")||raw.includes("pedido"))return ["Llegando","coming"];if(raw.includes("stock")||raw.includes("disponib"))return ["En stock","available"];return ["Consultar","unknown"];}
    grid.innerHTML=list.slice(catalogPage*catalogPageSize,(catalogPage+1)*catalogPageSize).map(p=>`<article class="catalog-teaser catalog-teaser-clickable" data-catalog-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver descripción de ${esc(p.name)}">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:`<div class="catalog-teaser-image"><span class="placeholder-icon">✳</span></div>`}<span><a data-catalog-detail href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></span><small>${esc(p.brand)}</small>${blackFridayProductPrice(p)}<a class="jp-card-wa" target="_blank" rel="noopener noreferrer" aria-label="Consultar por WhatsApp" href="${esc(wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p)+'\n'+location.origin+location.pathname+'?producto='+encodeURIComponent(p.id)))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.7-.4-2.3.6.6-2.3-.4-.7A8 8 0 0 1 12 4zm-3 3c-.6 0-1.5 1-1.5 2.3 0 2.8 3.5 6.5 6.6 7.2 1.4.3 2.9-.6 3-1.6.1-.5-2.5-1.8-2.8-1.6l-1 1.1c-1.5-.6-3-2-3.5-3.5l.8-.9c.2-.3-.8-3-1.6-3z"/></svg></a><em class="teaser-stock teaser-stock--${filteredStatus(p)[1]}"><i class="teaser-stock-dot" aria-hidden="true"></i><span>${filteredStatus(p)[0]}</span></em></article>`).join("");
    grid.querySelectorAll("[data-catalog-product]").forEach(card=>{
      decorateArrival(card,list.find(x=>String(x.id)===card.dataset.catalogProduct));
      const open=()=>{const p=list.find(x=>String(x.id)===card.dataset.catalogProduct);if(p)openProductInfo(p);};
      card.addEventListener("click",e=>{const link=e.target.closest("[data-catalog-detail]");if(link){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();open();return;}if(e.target.closest("[data-product-cart],a"))return;open();});
      card.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!e.target.closest("[data-product-cart],a")){e.preventDefault();open();}});
    });
    grid.querySelectorAll("[data-product-cart]").forEach(b=>b.addEventListener("click",()=>{if(window.JIMPORT_CART_ADD){if(!window.JIMPORT_CART_ADD(b.dataset.productCart))return;b.textContent="✓ Añadido al carrito";setTimeout(()=>b.textContent="＋ Añadir al carrito",1600);}else alert("El pedido todavía está cargando. Inténtalo nuevamente.");}));
    if(list.length)grid.append(catalogPagination(list.length,catalogPage,n=>{catalogPage=n;render();grid.scrollIntoView({block:'start'});}));
    if(!list.length)grid.innerHTML='<div class="empty">No hay productos para esta selección. <button type="button" id="emptyReset" class="clear-filters">Elegir otra marca o categoría</button></div>';
    document.getElementById("emptyReset")?.addEventListener("click",clearFilters);
    status.textContent=q?`Resultados de búsqueda: ${list.length} producto(s) encontrado(s)`:`Mostrando ${list.length?catalogPage*catalogPageSize+1:0}–${Math.min((catalogPage+1)*catalogPageSize,list.length)} de ${list.length} productos`;
    renderHero();
  }
  // La portada usa exclusivamente las fotografías registradas en Supabase.
  function renderShowcaseProducts(){
    const target=document.getElementById('jpShowcaseTrack');
    if(!target) return;
    const allProducts=uniqueProducts(products.filter(p=>p.active!==false&&!arrivalActive(p)));
    if(!allProducts.length){
      target.innerHTML='<p class="showcase-loading">Explora nuestros productos en el catálogo</p>';
      return;
    }
    const ordered=allProducts.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'es'));
    const renderCard=(p, hidden=false)=>{
      const state=String(p.stock||'').toLowerCase().includes('agot')?'Agotado':(String(p.stock||'').toLowerCase().includes('lleg')||String(p.stock||'').toLowerCase().includes('pedido')?'Llegando':'Disponible');
      const img=p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="jp-showcase-image-placeholder" aria-hidden="true">✦</div>`;
      return `<article class="jp-showcase-card jp-showcase-product-card" data-showcase-product="${esc(p.id)}" ${hidden?'aria-hidden="true"':''}>
        ${productWa(p)}<div class="jp-showcase-visual">${img}</div>
        <div class="jp-showcase-copy"><span class="jp-showcase-brand">${esc(p.brand||'JIMPORT')}</span><b><a href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></b><small>${esc(p.model||state)}</small><strong class="jp-showcase-price">${esc(displayPriceText(p))}</strong>${blackFridayEnabled&&blackFridayDiscount(p)>0?`<span class="bf-discount-badge">-${blackFridayDiscount(p)}% ${esc(campaignName.toUpperCase())}</span>`:''}</div>
      </article>`;
    };
    const duplicated=ordered.concat(ordered);
    target.innerHTML=duplicated.map((p,i)=>renderCard(p,i>=ordered.length)).join('');
    target.querySelectorAll('[data-showcase-product]').forEach(card=>card.addEventListener('click',ev=>{
      if(ev.target.closest('a')) return;
      const p=ordered.find(x=>String(x.id)===String(card.dataset.showcaseProduct));
      if(p)openProductInfo(p);
    }));
    target.querySelectorAll('.jp-showcase-card').forEach(card=>card.addEventListener('keydown',ev=>{
      if(ev.target===card&&(ev.key==='Enter' || ev.key===' ')){ev.preventDefault(); const p=ordered.find(x=>String(x.id)===String(card.dataset.showcaseProduct)); if(p)openProductInfo(p);}
    }));
    target.querySelectorAll('.jp-showcase-card').forEach(card=>card.setAttribute('tabindex','0'));
  }
  function renderHero(){
    const standard=document.getElementById('jpStandardHero');
    const blackFriday=document.getElementById('jpBlackFridayHero');
    const liveHero=document.getElementById('jpLiveHero');
    const liveActive=displayPriceMode==='live'&&!blackFridayEnabled;
    const campaignText=String(campaignName||'Black Friday').toLowerCase();
    const campaignTheme=/ofertas de la semana/.test(campaignText)?'weekly':/cyber|tecnolog|flash|11\.11|ofertas del mes/.test(campaignText)?'cyber':/navidad|fin de año|año nuevo/.test(campaignText)?'holiday':/san valentín|madre|mujer/.test(campaignText)?'love':/halloween|liquidación/.test(campaignText)?'night':/carnaval|niño|vacaciones/.test(campaignText)?'festival':/quito|latacunga|independencia|pichincha|regreso a clases/.test(campaignText)?'ecuador':'blackfriday';
    document.body.dataset.campaignTheme=blackFridayEnabled?campaignTheme:(liveActive?'live':'standard');
    if(standard)standard.hidden=blackFridayEnabled||liveActive;
    if(blackFriday){blackFriday.hidden=!blackFridayEnabled;blackFriday.setAttribute('aria-label',campaignName+' JIMPORT');blackFriday.querySelectorAll('[data-campaign-name]').forEach(el=>{el.textContent=(el.dataset.campaignName==='kicker'?'JIMPORT · ':'')+campaignName.toUpperCase();});}
    if(liveHero)liveHero.hidden=!liveActive;
    if(liveActive){renderLiveHero();if(heroTimer){clearInterval(heroTimer);heroTimer=null;}return;}
    if(!blackFridayEnabled){
      const featured=products.filter(p=>p.active!==false && !promotedProductIds.has(String(p.id)));
      const visual=document.getElementById('heroProductVisual'), name=document.getElementById('heroProductName'), brand=document.getElementById('heroProductBrand'), dots=document.getElementById('heroDots');
      if(visual&&name&&brand&&dots){
        if(!featured.length){visual.innerHTML='<div class="device">✦</div>';name.textContent='Tecnología para tu día a día';brand.textContent='UGREEN · Anker';dots.innerHTML='';}
        else{
          heroIndex=((heroIndex%featured.length)+featured.length)%featured.length;const p=featured[heroIndex];
          visual.innerHTML=p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" onerror="this.outerHTML='<div class=&quot;device&quot;>✦</div>'">`:'<div class="device">✦</div>';
          visual.insertAdjacentHTML('beforeend',productWa(p));
          name.textContent=p.name+(p.stock==='Agotado'?' · Agotado':'');brand.textContent=`${p.brand||'JIMPORT'} · ${displayPriceText(p)}`;
          dots.innerHTML=featured.map((_,i)=>`<button type="button" class="hero-dot ${i===heroIndex?'active':''}" data-index="${i}" aria-label="Ver producto ${i+1}"></button>`).join('');
          dots.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{heroIndex=Number(b.dataset.index);renderHero();restartHero();}));
        }
      }
      if(heroTimer){clearInterval(heroTimer);heroTimer=null;}
      return;
    }
    const discounted=uniqueProducts(products.filter(p=>p.active!==false)).filter(p=>campaignApplies(p)&&blackFridayPrice(p)>0).sort((a,b)=>blackFridayPrice(a)-blackFridayPrice(b));
    const topDiscount=document.getElementById('heroTopDiscount');
    const dealCount=document.getElementById('heroDealCount');
    const track=document.getElementById('heroBlackFridayTrack');
    if(topDiscount) topDiscount.textContent=discounted.length&&campaignName!=='Ofertas de la Semana'?`Hasta ${Math.max(...discounted.map(blackFridayDiscount))}% OFF`:'Precios especiales';
    if(dealCount) dealCount.textContent=`${discounted.length} ofertas disponibles`;
    if(!track)return;
    const featured=discounted.slice(0,6);
    if(!featured.length){track.innerHTML='<p class="showcase-loading">No hay productos publicados para mostrar.</p>';return;}
    track.innerHTML=featured.map(p=>{
      const discount=blackFridayDiscount(p), regular=blackFridayRegularPrice(p), sale=blackFridayPrice(p);
      return `<article class="jp-bf-card" data-bf-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver oferta de ${esc(p.name)}">${discount?`<span class="jp-bf-card-badge">-${discount}%</span>`:''}${productWa(p)}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="jp-bf-card-placeholder">✦</div>`}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3><a href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></h3>${discount?`<p class="jp-bf-card-prices"><del>${money(regular)}</del><strong>${money(sale)}</strong></p><span class="jp-bf-card-save">${esc(campaignName.toUpperCase())}</span>`:`<p class="jp-bf-card-prices"><strong>${displayPriceText(p)}</strong></p><span class="jp-bf-card-save">Precio especial</span>`}</div></article>`;
    }).join('');
    track.querySelectorAll('[data-bf-product]').forEach(card=>{
      const open=()=>{const p=featured.find(x=>String(x.id)===card.dataset.bfProduct);if(p)openProductInfo(p);};
      card.addEventListener('click',e=>{if(!e.target.closest('a'))open();});card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open();}});
    });
  }
  function renderLiveHero(){
    const active=uniqueProducts(products.filter(p=>p.active!==false));
    const count=document.getElementById('heroLiveCount'),track=document.getElementById('heroLiveTrack');
    if(count)count.textContent=`${active.length} disponibles`;
    if(!track)return;
    const featured=active.filter(p=>livePrice(p)>0).slice(0,6);
    if(!featured.length){track.innerHTML='<p class="showcase-loading">No hay productos con precios disponibles.</p>';return;}
    track.innerHTML=featured.map(p=>{const d=liveDiscount(p),price=livePrice(p);return `<article class="jp-bf-card jp-live-card" data-live-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver ${esc(p.name)} con precio LIVE">${false?`<span class="jp-bf-card-badge">-${d}%</span>`:''}${productWa(p)}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:'<div class="jp-bf-card-placeholder">✦</div>'}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3><a href="/?producto=${encodeURIComponent(p.id)}" style="color:inherit;text-decoration:none;font:inherit">${esc(p.name)}</a></h3><p class="jp-bf-card-prices">${liveShowDiscount&&d>0?`<del>${money(retailPrice(p))}</del>`:''}<strong>${money(price)}</strong></p><span class="jp-bf-card-save">PRECIO LIVE</span></div></article>`;}).join('');
    track.querySelectorAll('[data-live-product]').forEach(card=>{const open=()=>{const p=featured.find(x=>String(x.id)===card.dataset.liveProduct);if(p)openProductInfo(p);};card.addEventListener('click',e=>{if(!e.target.closest('a'))open();});card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open();}});});
  }
  function stepHero(dir){}
  function restartHero(){if(heroTimer)clearInterval(heroTimer);heroTimer=null;}
  document.getElementById('heroPrev')?.addEventListener('click',()=>stepHero(-1));document.getElementById('heroNext')?.addEventListener('click',()=>stepHero(1));

  let promotions = [], promoIndex = 0, promoTimer = null;
  async function loadPromotions(){
    if(!client){ initPromoControls(); return; }
    const {data,error}=await client.from("promotions").select("*").eq("active",true).order("created_at",{ascending:false});
    if(error){ console.warn("Promociones: ejecuta el bloque actualizado de schema.sql en Supabase.",error); initPromoControls(); return; }
    const now=Date.now();promotions=(data||[]).filter(p=>(!p.start_at||new Date(p.start_at).getTime()<=now)&&(!p.end_at||new Date(p.end_at).getTime()>=now)); promotedProductIds=new Set(promotions.filter(p=>p.product_id).map(p=>String(p.product_id))); renderPromotion(); initPromoControls(); render();
  }
  const moneyPromo=n=>new Intl.NumberFormat("es-EC",{style:"currency",currency:"USD"}).format(Number(n));
  function showPromotionInfo(p){
    let dlg=document.getElementById('jimportPromotionInfoDialog');
    if(!dlg){dlg=document.createElement('dialog');dlg.id='jimportPromotionInfoDialog';dlg.className='jimport-product-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});}
    const promoDiscount=blackFridayEnabled?blackFridayPromoDiscount(p):0;
    const price=p.sale_price!=null?`${promoDiscount?`<span class="bf-discount-badge">-${promoDiscount}% ${esc(campaignName.toUpperCase())}</span>`:''}<strong class="jimport-dialog-price">${moneyPromo(p.sale_price)}</strong>`:'';
    const old=p.sale_price!=null?`<p class="jimport-dialog-model"><del>${moneyPromo(blackFridayPromoDiscount(p)>0?blackFridayPromoRegular(p):(p.regular_price??p.sale_price))}</del></p>`:'';
    dlg.innerHTML=`<div class="jimport-dialog-head"><strong>Descripción de la promoción</strong><button type="button" class="jimport-dialog-close" aria-label="Cerrar descripción">✕</button></div>${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.title)}" style="width:100%;max-height:230px;object-fit:contain">`:''}<h3>${esc(p.title)}</h3><p class="jimport-dialog-text">${esc(p.description||'Consulta los detalles de esta promoción con nuestro equipo.')}</p>${old}${price}<a class="button" target="_blank" rel="noopener noreferrer" href="${wa(`Hola JIMPORT, deseo información sobre la promoción ${p.title}${p.sale_price!=null?'\nPrecio: '+moneyPromo(p.sale_price):''}${productPhoto(p)}`)}">Consultar por WhatsApp ↗</a>`;
    dlg.querySelector('.jimport-dialog-close').onclick=()=>dlg.close();
    dlg.showModal();
  }
  function renderPromotion(){
    const slide=document.getElementById("promoSlide"), dots=document.getElementById("promoDots");
    if(!slide||!dots)return;
    if(!promotions.length){
      slide.innerHTML='<div class="promo-art"><div class="promo-orbit"></div><span class="promo-spark">✦</span></div><div class="promo-copy"><span class="promo-kicker">JIMPORT · PROMOCIONES</span><h3>Ofertas especiales te esperan</h3><p>Pronto encontrarás aquí nuestras promociones. Escríbenos para conocer las ofertas actuales.</p><a class="button" href="'+wa()+'" target="_blank" rel="noopener">Consultar ofertas ↗</a></div>';
      dots.innerHTML=""; return;
    }
    promoIndex=((promoIndex%promotions.length)+promotions.length)%promotions.length;
    const p=promotions[promoIndex];
    const whatsappHref=wa(`Hola JIMPORT, vi la promoción "${p.title}" en su página web.${p.sale_price!=null?`\n💵 Precio de promoción: ${moneyPromo(p.sale_price)}`:""} ¿Podrían darme más información y confirmar disponibilidad?${productPhoto(p)}`);
    slide.innerHTML=`<div class="promo-art"><img src="${esc(p.image_url)}" alt="${esc(p.title)}" loading="lazy" onerror="this.style.display='none'"><div class="promo-orbit"></div></div><div class="promo-copy"><span class="promo-kicker">JIMPORT · OFERTA ESPECIAL</span><h3>${esc(p.title)}</h3><p class="promo-hint">Pulsa la promoción para ver su descripción y detalles</p>${p.sale_price!=null?`<p class="promo-price">${blackFridayEnabled&&blackFridayPromoDiscount(p)>0?`<span class="bf-discount-badge">-${blackFridayPromoDiscount(p)}% ${esc(campaignName.toUpperCase())}</span>`:""}<del>${p.regular_price!=null?esc(moneyPromo(p.regular_price)):""}</del> <strong>${esc(moneyPromo(p.sale_price))}</strong></p>`:""}</div>`;
    slide.insertAdjacentHTML('beforeend',waBadge(whatsappHref));
    slide.classList.add('jp-wa-promo');
    slide.style.cursor='pointer';
    slide.onclick=e=>{if(!e.target.closest('a'))showPromotionInfo(p);};
    slide.setAttribute('role','button');slide.setAttribute('tabindex','0');
    slide.onkeydown=e=>{if(e.target===slide&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showPromotionInfo(p);}};
    dots.innerHTML=promotions.map((_,i)=>`<button type="button" class="promo-dot ${i===promoIndex?"active":""}" data-index="${i}" aria-label="Ver promoción ${i+1}"></button>`).join("");
    dots.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{promoIndex=Number(b.dataset.index);renderPromotion();restartPromo();}));
  }
  function stepPromo(dir){if(!promotions.length)return;promoIndex=(promoIndex+dir+promotions.length)%promotions.length;renderPromotion();restartPromo();}
  function restartPromo(){if(promoTimer)clearInterval(promoTimer);promoTimer=null;}
  function initPromoControls(){
    document.getElementById("promoPrev")?.addEventListener("click",()=>stepPromo(-1));
    document.getElementById("promoNext")?.addEventListener("click",()=>stepPromo(1));
    renderPromotion(); restartPromo();
  }
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  document.querySelectorAll('[data-brand]').forEach(link=>link.addEventListener('click',()=>{
    search.value=''; if(categoryFilter)categoryFilter.value='';
    const selected=link.dataset.brand;
    const match=[...brandFilter.options].find(o=>norm(o.value)===norm(selected));
    brandFilter.value=match?match.value:selected; render();
  }));
  const reviewForm=document.getElementById('reviewForm'), reviewsList=document.getElementById('reviewsList');
  let reviewsLoading=false, lastReviewsSignature=null;
  async function loadReviews(){
    if(reviewsLoading)return;
    reviewsLoading=true;
    try {
    if(!client){reviewsList.textContent='Las opiniones estarán disponibles cuando se conecte la base de datos.';return;}
    const {data,error}=await client.from('reviews').select('name,rating,comment,created_at,verified_purchase').eq('approved',true).order('created_at',{ascending:false}).limit(30);
    if(error){reviewsList.textContent='Las opiniones estarán disponibles cuando se configure la tabla de reseñas.';return;}
    const signature=JSON.stringify(data||[]);
    if(signature===lastReviewsSignature)return;
    lastReviewsSignature=signature;
    const summary=document.getElementById('reviewSummary');
    const ratings=(data||[]).map(r=>Math.max(1,Math.min(5,Number(r.rating)||1)));
    const avg=ratings.length?ratings.reduce((a,b)=>a+b,0)/ratings.length:0;
    if(summary)summary.textContent=data.length?`${avg.toFixed(1)} de 5 estrellas · ${data.length} opiniones publicadas (últimas 30)`:'Sé la primera persona en compartir tu experiencia';
    if(!data.length){reviewsList.textContent='Todavía no hay opiniones publicadas. ¡Sé la primera persona en compartir tu experiencia!';return;}
    const splitReview=raw=>{const match=String(raw||'').match(/^\[CIUDAD: ([^\]\r\n]{1,60})\]\n/);return {city:match?match[1]:'',comment:match?String(raw).slice(match[0].length):String(raw||'')};};
    const getInitials=name=>String(name||'Cliente').trim().split(/\s+/).slice(0,2).map(w=>w.charAt(0).toUpperCase()).join('');
    const card=r=>{
      const rating=Math.max(1,Math.min(5,Number(r.rating)||1));
      const detail=splitReview(r.comment);
      return `<article class="jm-op-card" aria-label="Opinión de ${esc(r.name)}, ${rating} de 5 estrellas">
        <span class="jm-op-avatar" aria-hidden="true">${esc(getInitials(r.name))}</span>
        <div class="jm-op-content"><div class="jm-op-top"><strong>${esc(r.name)}</strong>${r.verified_purchase?'<span class="jm-op-check" title="Compra verificada" aria-label="Compra verificada">✓</span>':''}<span class="jm-op-stars" aria-label="${rating} de 5 estrellas">${'★'.repeat(rating)}${'☆'.repeat(5-rating)}</span></div>${detail.city?`<span class="jm-op-city">📍 ${esc(detail.city)}</span>`:''}<p title="${esc(detail.comment)}">${esc(detail.comment)}</p></div>
      </article>`;
    };
    let allButton=document.getElementById('jpAllReviews');
    if(!allButton){allButton=document.createElement('button');allButton.id='jpAllReviews';allButton.type='button';allButton.className='button button-outline';allButton.textContent='Leer todas las opiniones';reviewsList.after(allButton);}
    allButton.onclick=async()=>{let d=document.getElementById('jpAllReviewsDialog');if(!d){d=document.createElement('dialog');d.id='jpAllReviewsDialog';document.body.append(d);}d.innerHTML='<button type="button" class="button" data-close>Cerrar ✕</button><h2>Opiniones de clientes</h2><div data-reviews>Cargando…</div>';d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();const target=d.querySelector('[data-reviews]');try{let all=[],offset=0;while(true){const result=await client.from('reviews').select('name,rating,comment,created_at,verified_purchase').eq('approved',true).order('created_at',{ascending:false}).range(offset,offset+99);if(result.error)throw result.error;all.push(...result.data);if(result.data.length<100)break;offset+=100;}target.innerHTML=all.map(card).join('')||'No hay opiniones publicadas.';}catch(e){target.textContent='No se pudieron cargar las opiniones.';}};
    const rows=[data.filter((_,i)=>i%2===0),data.filter((_,i)=>i%2===1)];
    if(!rows[1].length)rows[1]=[...rows[0]];
    reviewsList.innerHTML=`<div class="jm-op-marquee" aria-label="Opiniones verificadas publicadas por clientes de JIMPORT">${rows.map((row,i)=>{
      const normalized=row.length===1?Array(4).fill(row[0]):row.length===2?[...row,...row]:row;
      const items=normalized.map(card).join('');
      return `<div class="jm-op-viewport"><div class="jm-op-track jm-op-track-${i+1}"><div class="jm-op-set">${items}</div><div class="jm-op-set" aria-hidden="true">${items}</div></div></div>`;
    }).join('')}</div>`;
    } finally { reviewsLoading=false; }
  }
  reviewForm?.addEventListener('submit',async e=>{
    e.preventDefault(); const msg=document.getElementById('reviewMessage'), btn=document.getElementById('reviewSubmit');
    if(!client){msg.textContent='El formulario requiere configurar Supabase.';return;}
    const firstName=document.getElementById('reviewName').value.trim(), lastName=document.getElementById('reviewLastName').value.trim(), name=`${firstName} ${lastName}`.trim(), comment=document.getElementById('reviewComment').value.trim(), city=(document.getElementById('reviewCity')?.value||'').trim(), rating=Number(document.getElementById('reviewRating').value);
    if(!firstName||!lastName||name.length>70||comment.length<10||rating<1||rating>5||city.length>60||/[\r\n\]]/.test(city)){msg.textContent='Completa todos los campos correctamente.';return;}
    btn.disabled=true;msg.textContent='Enviando opinión…';
    const code=document.getElementById('reviewCode').value.trim();
    const commentWithCity=city?`[CIUDAD: ${city}]\n${comment}`:comment;
    if(commentWithCity.length>1000){btn.disabled=false;msg.textContent='Acorta un poco el comentario para incluir la ciudad.';return;}
    const {error}=await client.rpc('submit_verified_review',{purchase_code:code,reviewer_name:name,review_rating:rating,review_comment:commentWithCity});
    btn.disabled=false;
    if(error){msg.textContent='No se pudo verificar la compra o el código ya fue utilizado. Comprueba el código y vuelve a intentarlo.';return;}
    reviewForm.reset();msg.textContent='¡Gracias! Tu opinión fue recibida y se publicará después de su aprobación.';
  });
  const ratingPicker=document.getElementById('ratingPicker'), ratingSelect=document.getElementById('reviewRating');
  function paintRating(){const value=Number(ratingSelect?.value||0);ratingPicker?.querySelectorAll('button').forEach(button=>{const selected=Number(button.dataset.rating)<=value;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(Number(button.dataset.rating)===value));});}
  ratingPicker?.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{ratingSelect.value=button.dataset.rating;paintRating();}));
  ratingSelect?.addEventListener('change',paintRating);reviewForm?.addEventListener('reset',()=>requestAnimationFrame(paintRating));paintRating();
  if(reviewsList){
    loadReviews();
    // Actualiza las opiniones aprobadas en pestañas abiertas, sin recargar toda la tienda.
    setInterval(()=>{if(!document.hidden)loadReviews();},20000);
    window.addEventListener('focus',loadReviews);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadReviews();});
  }
  function clearFilters(){search.value="";brandFilter.value="";if(categoryFilter)categoryFilter.value="";render();}
  document.getElementById("clearFilters")?.addEventListener("click",clearFilters);
  const initialSearch=new URLSearchParams(location.search).get("buscar");
  if(initialSearch){search.value=initialSearch;brandFilter.value="";if(categoryFilter)categoryFilter.value="";}
  search.removeAttribute("list");
  document.getElementById("jimportSearchSuggestions")?.remove();
  const runCatalogSearch=()=>{render();window.JPTrack?.("search",search.value.trim(),document.querySelectorAll("[data-catalog-product]").length===0);if(search.value.trim()){document.getElementById("status")?.scrollIntoView({behavior:"smooth",block:"start"});}};
  document.getElementById("jimportSearchButton")?.addEventListener("click",runCatalogSearch);
  search.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();search.blur();document.getElementById("jpSuggestions").hidden=true;runCatalogSearch();}});
  window.addEventListener('popstate',()=>{
    const productId=new URLSearchParams(location.search).get('producto');
    const dlg=document.getElementById('jimportProductInfoDialog');
    if(productId){const product=rawProducts.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
    else if(dlg?.open)dlg.close();else restoreHomeSEO();
  });
  document.getElementById("jpQuickSearch")?.addEventListener("click",()=>search.focus());
  search.addEventListener("focus",render);
  document.addEventListener("click",e=>{if(!e.target.closest(".jimport-search-box"))document.getElementById("jpSuggestions").hidden=true;});
  search.addEventListener("input",render); brandFilter.addEventListener("change",render); categoryFilter?.addEventListener("change",render);
  load().then(()=>{
    restartHero();
    const productId=new URLSearchParams(location.search).get('producto');
    if(productId){const product=rawProducts.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
  });
  loadPromotions();
})();
