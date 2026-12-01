(() => {
  const cfg = window.JIMPORT_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.startsWith("PEGA_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("PEGA_");
  const client = configured && window.supabase?.createClient ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const grid = document.getElementById("productGrid"), status = document.getElementById("status");
  const search = document.getElementById("search"), brandFilter = document.getElementById("brandFilter"), categoryFilter = document.getElementById("categoryFilter");
  const money = n => new Intl.NumberFormat("es-EC", {style:"currency",currency:cfg.CURRENCY || "USD",minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n || 0));
  const productPhoto = p => p?.image_url ? "\n📷 Fotografía: " + p.image_url : "";
  const wa = (msg="Hola JIMPORT, quisiera información sobre sus productos.") => `https://wa.me/${(cfg.WHATSAPP_NUMBER||"").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`;
  ["headerWhatsapp","contactWhatsapp","floatWhatsapp"].forEach(id => { const el=document.getElementById(id); if(el) el.href=wa(); });
  const yearNode=document.getElementById("year"); if(yearNode) yearNode.textContent = new Date().getFullYear();
  let products = [], heroIndex = 0, heroTimer = null, promotedProductIds = new Set(), displayPriceMode = "retail", blackFridayEnabled = false, blackFridayPercent = 6, liveShowDiscount = true, blackFridayCampaign = "black_friday";
  let campaignState={}; const campaignLabel=()=>campaignState.campaign_title||JCampaign.label(blackFridayCampaign);
  const basePrice = p => displayPriceMode === "wholesale" ? Number(p.wholesale_price ?? p.price ?? 0) : displayPriceMode === "live" ? livePrice(p) : Number(p.price || 0);
  const displayPrice = p => basePrice(p);
  const displayPriceText = p => money(displayPrice(p));
  const retailPrice = p => Number(p?.price || 0);
  const livePrice = p => { const r=retailPrice(p), w=Number(p?.wholesale_price ?? p?.price ?? 0); return r>0 && w>0 ? Math.floor((r+w)/2) : (r||w||0); };
  const liveDiscount = p => { const r=retailPrice(p), l=livePrice(p); return r>0 && l<r ? Math.round((r-l)/r*100) : 0; };
  const livePriceMarkup = p => { const l=livePrice(p), d=liveDiscount(p); return `<strong class="teaser-price jp-live-price">${money(l)}</strong>${liveShowDiscount&&d>0?`<span class="jp-live-discount">-${d}% LIVE</span>`:""}`; };
  const wholesalePrice = p => Number(p?.wholesale_price ?? p?.price ?? 0);
  // Black Friday es una capa visual sobre el modo seleccionado: NO cambia los precios guardados.
  const blackFridayPrice = p => displayPrice(p);
  const blackFridayReference = p => JCampaign.reference(basePrice(p),blackFridayPercent);
  const blackFridayRegularPrice = p => JCampaign.verified(p,basePrice(p),blackFridayPercent);
  const blackFridayDiscount = p => JCampaign.saving(basePrice(p),blackFridayRegularPrice(p));
  const campaignReferenceMarkup = p => blackFridayEnabled && blackFridayPercent>0 && blackFridayReference(p)>basePrice(p) ? `<small class="jc-reference">Referencia calculada: ${money(blackFridayReference(p))} (+${blackFridayPercent}% sobre precio especial; no es precio anterior)</small>` : '';
  const blackFridayPriceText = p => money(blackFridayPrice(p));
  const blackFridayBadge = discount => discount>0 ? `<span class="bf-discount-badge">-${discount}%</span>` : '';
  const blackFridayProductPrice = p => {
    if(!blackFridayEnabled) return displayPriceMode==='live' ? livePriceMarkup(p) : `<strong class="teaser-price">${displayPriceText(p)}</strong>${!blackFridayEnabled&&p.old_price?`<del class="teaser-old-price">${money(p.old_price)}</del>`:''}`;
    const d=blackFridayDiscount(p), regular=blackFridayRegularPrice(p), sale=blackFridayPrice(p);
    return d>0 ? `${blackFridayBadge(d)}<del class="bf-regular-price">${money(regular)}</del><strong class="teaser-price bf-sale-price">${money(sale)}</strong>` : `<strong class="teaser-price">${money(sale)}</strong>${campaignReferenceMarkup(p)}`;
  };
  const blackFridayComboSale = c => Number(c.combo_price||0);
  const blackFridayComboRegular = c => Math.round(blackFridayComboSale(c)/(1-Math.max(0,Math.min(90,blackFridayPercent))/100));
  const blackFridayComboDiscount = c => 0;
  const blackFridayPromoSale = p => Number(p.sale_price||0);
  const blackFridayPromoRegular = p => Math.round(blackFridayPromoSale(p)/(1-Math.max(0,Math.min(90,blackFridayPercent))/100));
  const blackFridayPromoDiscount = p => 0;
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
    displayPriceMode=JCampaign.mode(data);
    campaignState=data; blackFridayEnabled=JCampaign.active(data); window.JCampaignUI.update(data);
    blackFridayPercent=Math.max(0,Math.min(90,Number(data.black_friday_percent??6)));
    liveShowDiscount=data.live_show_discount!==false;blackFridayCampaign=data.black_friday_campaign||'black_friday';
    document.body.classList.toggle('black-friday-active',blackFridayEnabled);document.body.classList.toggle('cyber-monday-active',blackFridayEnabled&&blackFridayCampaign==='cyber_monday');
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
      const settings = {display_price_mode:displayPriceMode,black_friday_enabled:blackFridayEnabled,black_friday_percent:blackFridayPercent,black_friday_campaign:blackFridayCampaign,live_show_discount:liveShowDiscount,campaign_start_at:campaignState.campaign_start_at,campaign_end_at:campaignState.campaign_end_at,campaign_title:campaignState.campaign_title,campaign_discount_mode:campaignState.campaign_discount_mode};
      const signature = JSON.stringify(settings);
      if(lastSettingsSignature !== null && signature !== lastSettingsSignature){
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
    target.innerHTML=productDialogPriceMarkup(p);
    const link=dlg.querySelector('a[href^="https://wa.me/"]');
    if(link)link.href=wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p));
  }
  function productDialogPriceMarkup(p){
    const sale=blackFridayPrice(p), regular=blackFridayRegularPrice(p), discount=blackFridayEnabled?blackFridayDiscount(p):0;
    const live=livePrice(p), livePct=liveDiscount(p);
    return blackFridayEnabled&&discount>0
      ? `<div class="jimport-dialog-bf"><span class="jimport-dialog-bf-tag">${esc(campaignLabel())}</span><p class="jimport-dialog-model">Precio anterior <del>${money(regular)}</del></p><strong class="jimport-dialog-price">Precio especial ${money(sale)}</strong><span class="jc-clock" data-jc-global></span><small class="jimport-dialog-save">-${discount}% ${esc(campaignLabel())}</small></div>`
      : displayPriceMode==='live' ? `<div class="jimport-dialog-live"><span>PRECIO LIVE</span><strong class="jimport-dialog-price">${money(live)}</strong>${liveShowDiscount&&livePct>0?`<small>Ahorras ${livePct}% frente al precio público</small>`:''}</div>`
      : `<strong class="jimport-dialog-price">${displayPriceText(p)}</strong>${campaignReferenceMarkup(p)}`;
  }
  window.addEventListener('jimport:campaign-ended',()=>{if(!JCampaign.expired(campaignState))return;blackFridayEnabled=false;displayPriceMode='retail';document.body.classList.remove('black-friday-active','cyber-monday-active','live-price-active');render();renderPromotion();updateOpenProductPrice();window.dispatchEvent(new CustomEvent('jimport:prices-changed',{detail:{display_price_mode:'retail',black_friday_enabled:false,black_friday_percent:blackFridayPercent,black_friday_campaign:blackFridayCampaign}}));});
  setInterval(syncOpenPagePrices,5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncOpenPagePrices();});
  window.addEventListener('focus',syncOpenPagePrices);
  function whatsappProductPrice(p){
    const price=displayPrice(p);
    const modeLabel=displayPriceMode==='wholesale'?'PRECIO POR MAYOR':displayPriceMode==='live'?'PRECIO LIVE':'PRECIO PÚBLICO';
    return `Modalidad vigente: ${modeLabel}${blackFridayEnabled?' + '+campaignLabel():''}\nPrecio del producto: ${money(price)}`;
  }
  function productWhatsappHref(p){
    return wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p));
  }
  function productCardMarkup(p, options={}){
    const statusFn = options.statusFn || (()=>['Consultar','unknown']);
    const [stockText, stockClass] = statusFn(p);
    const discount = blackFridayEnabled ? blackFridayDiscount(p) : 0;
    const regular = blackFridayRegularPrice(p);
    const sale = blackFridayPrice(p);
    const imageMarkup = p.image_url && /^https?:\/\//i.test(p.image_url)
      ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`
      : `<div class="catalog-teaser-image"><span class="placeholder-icon">✳</span></div>`;
    const tagLabel = blackFridayEnabled && discount > 0 ? '🔥 '+campaignLabel() : '📦 CATÁLOGO';
    const priceMarkup = blackFridayEnabled && discount > 0
      ? `<div class="catalog-card-price-row"><span class="jc-clock" data-jc-global></span><span class="catalog-card-discount">-${discount}% ${esc(campaignLabel())}</span><del class="teaser-old-price">${money(regular)}</del><strong class="teaser-price">${money(sale)}</strong></div>`
      : `<div class="catalog-card-price-row"><strong class="teaser-price">${displayPriceText(p)}</strong>${!blackFridayEnabled&&p.old_price?`<del class="teaser-old-price">${money(p.old_price)}</del>`:''}${campaignReferenceMarkup(p)}</div>`;
    const productDataAttr = options.productDataAttr || 'data-catalog-product';
    const cartAttr = options.cartAttr || 'data-product-cart';
    const whatsappAttr = options.whatsAttr || 'data-product-wa';
    return `<article class="catalog-teaser catalog-teaser-clickable" ${productDataAttr}="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver descripción de ${esc(p.name)}"><div class="catalog-card-media">${imageMarkup}<a class="card-whatsapp-fab" ${whatsappAttr}="${esc(p.id)}" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(p.name)} por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a></div><div class="catalog-card-content"><h3 class="catalog-card-title">${esc(p.name)}</h3><small class="catalog-card-brand">${esc(p.brand || 'JIMPORT')}</small><div class="teaser-pricing">${priceMarkup}</div><em class="teaser-stock teaser-stock--${stockClass}"><i class="teaser-stock-dot" aria-hidden="true"></i><span>${stockText}</span></em><div class="catalog-card-actions"><button type="button" class="teaser-brand-button card-cart-button" ${cartAttr}="${esc(p.id)}">Añadir al pedido</button></div></div></article>`;
  }
  // Recupera todos los productos publicados, incluso si el proyecto contiene más de 1000.
  // No se modifica ni se borra ningún registro de Supabase.
  async function load() {
    if (!client) { products=[]; status.textContent="No se pudo conectar con el catálogo. Comprueba config.js."; render(); return; }
    try {
      try{await refreshPriceSettings();}catch(e){console.warn(e);}
      lastSettingsSignature=JSON.stringify({display_price_mode:displayPriceMode,black_friday_enabled:blackFridayEnabled,black_friday_percent:blackFridayPercent,black_friday_campaign:blackFridayCampaign,live_show_discount:liveShowDiscount,campaign_start_at:campaignState.campaign_start_at,campaign_end_at:campaignState.campaign_end_at,campaign_title:campaignState.campaign_title,campaign_discount_mode:campaignState.campaign_discount_mode});
      const all=[]; const batchSize=500;
      for(let offset=0;offset<50000;offset+=batchSize){
        const {data,error}=await client.from("products").select("*").order("created_at",{ascending:false}).range(offset,offset+batchSize-1);
        if(error) throw error;
        all.push(...(data||[]));
        if(!data || data.length<batchSize) break;
      }
      // Los productos antiguos sin columna active se consideran visibles.
      products=uniqueProducts(all.filter(p=>p.active!==false));
      render();
    } catch(error){
      console.error("JIMPORT: error al cargar productos",error);
      products=[];
      render();
      status.textContent="No se pudieron recuperar los productos de Supabase. Revisa la conexión y los permisos de lectura.";
    }
  }
  function norm(v){return String(v??"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");}
  // Busca por palabras clave en todos los datos visibles del producto.
  // Ej.: "100w", "100 W" y "100 watts" encuentran los artículos de 100 W.
  function searchable(v){return norm(v).replace(/(\d+)\s*(watts?|w)(?![a-z])/g,"$1w").replace(/[^a-z0-9]+/g," ").trim();}
  function matchesSearch(p, query){
    const content=searchable([p.name,p.brand,p.model,p.description,p.category,p.sku,p.specifications,p.features].filter(v=>typeof v==="string"||typeof v==="number").join(" "));
    const stopWords=new Set(["busco","buscar","quiero","necesito","me","un","una","unos","unas","de","del","el","la","los","las","con","para","por","favor","que","tenga","tienen","tiene","producto","productos","algun","alguna"]);
    const terms=searchable(query).split(/\s+/).filter(term=>term&&!stopWords.has(term));
    return terms.every(term=>content.includes(term));
  }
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

  function productGallery(p){
    const extras=Array.isArray(p.gallery_images)?p.gallery_images:(Array.isArray(p.images)?p.images:[]);
    const urls=[p.image_url,...extras].filter(v=>typeof v==='string'&&/^https?:\/\//i.test(v));
    return [...new Set(urls)].slice(0,12);
  }
  // SEO por producto: cada ficha tiene una URL compartible e indexable.
  const homeTitle=document.title;
  const homeDescription=document.querySelector('meta[name="description"]')?.content||'JIMPORT: tecnología y accesorios en Ecuador.';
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
    const url=new URL(window.location.href);url.searchParams.set('producto',String(p.id));
    setCanonical(url.toString());
    let schema=document.getElementById('jimportProductSchema');
    if(!schema){schema=document.createElement('script');schema.id='jimportProductSchema';schema.type='application/ld+json';document.head.appendChild(schema);}
    const data={'@context':'https://schema.org','@type':'Product','name':name,'brand':{'@type':'Brand','name':brand},'description':description,'url':url.toString()};
    if(p.image_url&&/^https?:\/\//i.test(p.image_url))data.image=[p.image_url];
    if(p.sku)data.sku=String(p.sku);
    schema.textContent=JSON.stringify(data);
  }
  function restoreHomeSEO(){
    document.title=homeTitle;
    const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=homeDescription;
    setCanonical('https://jimport-web.vercel.app/');
    document.getElementById('jimportProductSchema')?.remove();
  }
  function openProductInfo(p, updateUrl=true){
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
    dlg.dataset.currentProductId=String(p.id);
    const priceBlock=productDialogPriceMarkup(p);
    const waPrice=whatsappProductPrice(p);
    const smart=smartProductCopy(p), gallery=productGallery(p);
    const galleryHtml=gallery.length?`<div class="jp-ai-gallery" aria-label="Fotografías del producto">${gallery.map((url,i)=>`<button type="button" class="jp-ai-photo ${i===0?'is-active':''}" data-gallery-index="${i}" aria-label="Ver fotografía ${i+1}"><img src="${esc(url)}" alt="${esc(p.name)} fotografía ${i+1}" loading="lazy"></button>`).join('')}</div>`:'<p class="jp-ai-no-photos">No hay fotografías adicionales registradas todavía.</p>';
    dlg.innerHTML=`<div class="jimport-dialog-head"><strong>✨ Ficha inteligente JIMPORT</strong><button type="button" aria-label="Cerrar características" class="jimport-dialog-close">✕</button></div><div class="jp-ai-main-photo">${gallery[0]?`<img id="jpAiMainPhoto" src="${esc(gallery[0])}" alt="${esc(p.name)}">`:'<div class="jp-ai-photo-empty">📦 Fotografía no disponible</div>'}</div>${galleryHtml}<h3>${esc(p.name)}</h3><p class="jimport-dialog-model">${esc(p.brand||'JIMPORT')} ${p.model?'· '+esc(p.model):''} ${p.category?'· '+esc(p.category):''}</p><section class="jp-ai-section"><h4>Descripción del producto</h4><p>${esc(smart.intro)}</p><p class="jimport-dialog-text">${esc(smart.description)}</p><p class="jp-ai-note">La IA generativa puede ampliar esta información usando únicamente los datos técnicos registrados.</p><button type="button" class="jp-ai-generate-button" id="jpAiGenerate" hidden>✨ Generar descripción con IA</button><div id="jpAiGenerated" aria-live="polite"><p class="jp-ai-loading">Preparando la descripción inteligente…</p></div></section><section class="jp-ai-section"><h4>Características y beneficios</h4><p>${esc(smart.benefit)}</p>${p.specifications?`<p class="jimport-dialog-text"><b>Especificaciones:</b> ${esc(typeof p.specifications==='string'?p.specifications:JSON.stringify(p.specifications))}</p>`:''}${p.features?`<p class="jimport-dialog-text"><b>Funciones:</b> ${esc(typeof p.features==='string'?p.features:JSON.stringify(p.features))}</p>`:''}</section><div data-jp-current-price>${priceBlock}</div><a class="button" target="_blank" rel="noopener" href="${wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+waPrice+productPhoto(p))}">Consultar por WhatsApp ↗</a>`;
    dlg.querySelector('a[href^="https://wa.me/"]')?.addEventListener('click',async e=>{
      e.preventDefault();
      const tab=window.open('about:blank','_blank');
      try{
        await refreshPriceSettings();
        const link=wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p));
        if(tab) tab.location.replace(link); else window.location.href=link;
      }catch(error){if(tab)tab.close();alert('No se pudo confirmar el precio vigente. Intenta de nuevo para evitar enviar un precio equivocado.');}
    });
    dlg.querySelectorAll('[data-gallery-index]').forEach(btn=>btn.addEventListener('click',()=>{const url=gallery[Number(btn.dataset.galleryIndex)];const main=dlg.querySelector('#jpAiMainPhoto');if(main&&url)main.src=url;dlg.querySelectorAll('.jp-ai-photo').forEach(x=>x.classList.toggle('is-active',x===btn));}));
    dlg.querySelector('#jpAiGenerate').addEventListener('click',()=>generateProductDescriptionWithAI(p,dlg,smart));
    dlg.querySelector('.jimport-dialog-close').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();
    // Genera automáticamente la descripción IA al abrir la ficha del producto.
    generateProductDescriptionWithAI(p,dlg,smart);
  }
  
  window.JIMPORT_OPEN_PRODUCT_INFO=openProductInfo;

function smartResults(){
 const form=document.getElementById('jsaForm'), target=document.getElementById('jsaResults'), hint=document.getElementById('jsaHint');
 if(!form || !form.dataset.searched || !window.JIMPORT_SMART_RANK)return;
 const device=document.getElementById('jsaDevice').value, model=document.getElementById('jsaModel').value.trim(), type=document.getElementById('jsaType').value, budget=Number(document.getElementById('jsaBudget').value);
 if(!Number.isFinite(budget)||budget<=0){target.innerHTML='';hint.textContent='Ingresa un presupuesto válido.';return;}
 const ranked=products.filter(p=>!p.demo&&displayPrice(p)>0&&displayPrice(p)<=budget).map(p=>({p,r:window.JIMPORT_SMART_RANK(p,type,device,model)})).filter(x=>x.r).sort((a,b)=>b.r.score-a.r.score||displayPrice(a.p)-displayPrice(b.p)).slice(0,3);
 hint.textContent=ranked.length?'Opciones dentro de tu presupuesto. Confirma compatibilidad y stock antes de comprar. '+(device==='samsung'&&type==='charger'?'Para carga de 45 W, verifica modelo, PPS y cable de 5 A.':''):'No encontramos opciones dentro de tu presupuesto. Cambia los filtros o consulta por WhatsApp.';
 target.innerHTML=ranked.map(({p,r})=>`<article class="jsa-result">${p.image_url&&/^https?:\/\//i.test(p.image_url)?`<img loading="lazy" src="${esc(p.image_url)}" alt="${esc(p.name)}">`:''}<div><strong>${esc(p.name)}</strong><div class="jsa-price">${blackFridayProductPrice(p)}</div><small>${esc(r.notes)} · ${esc(p.stock||'Consultar stock')}</small><div class="jsa-actions"><button type="button" data-jsa-id="${esc(p.id)}">Ver detalles</button><a target="_blank" rel="noopener noreferrer" href="${esc(wa('Hola JIMPORT, quisiera confirmar compatibilidad con '+device+' '+model+' del producto '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p)))}">WhatsApp</a></div></div></article>`).join('');
 if(!ranked.length)target.innerHTML=`<a target="_blank" rel="noopener noreferrer" href="${esc(wa('Hola JIMPORT, busco '+type+' para '+device+' '+model+' con presupuesto de $'+budget))}">Solicitar asesoría por WhatsApp</a>`;
 target.querySelectorAll('[data-jsa-id]').forEach(b=>b.addEventListener('click',()=>{const p=products.find(p=>String(p.id)===b.dataset.jsaId);if(p)openProductInfo(p);}));
 }
 const smartForm=document.getElementById('jsaForm');
 if(smartForm){smartForm.addEventListener('submit',e=>{e.preventDefault();smartForm.dataset.searched='1';smartResults();});document.getElementById('jsaToggle').addEventListener('click',e=>{const body=document.getElementById('jsaBody');body.hidden=!body.hidden;e.currentTarget.setAttribute('aria-expanded',String(!body.hidden));e.currentTarget.textContent=body.hidden?'Buscar mi accesorio →':'Cerrar asistente';});}
 const smartNav=document.getElementById('jsaNav');
 if(smartNav&&smartForm){smartNav.addEventListener('click',()=>{const body=document.getElementById('jsaBody');if(body.hidden)document.getElementById('jsaToggle').click();});}
 function render() {
    smartResults();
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
    const list=uniqueProducts(products.filter(p=>!promotedProductIds.has(String(p.id))&&(!q||matchesSearch(p,q))&&(!brand||norm(p.brand)===norm(brand))&&(!category||norm(p.category||"VARIOS")===norm(category))));
    renderCatalogTeasers();
    renderShowcaseProducts();
    if(!brand && !category && !q && !blackFridayEnabled){
      grid.innerHTML='<div class="empty catalog-welcome"><strong>¿Qué estás buscando?</strong><p>Selecciona una marca o categoría para explorar nuestros productos.</p></div>';
      status.textContent=products.length?`${products.length} productos disponibles. Selecciona una marca o categoría.`:'Selecciona una marca o categoría para ver los productos.';
      renderHero();return;
    }
    grid.classList.add("catalog-same-design");
    function filteredStatus(p){const raw=String(p.stock||"").toLowerCase().trim();if(raw.includes("agot")||raw.includes("sin stock"))return ["Agotado","out"];if(raw.includes("lleg")||raw.includes("próxim")||raw.includes("proxim")||raw.includes("pedido"))return ["Llegando","coming"];if(raw.includes("stock")||raw.includes("disponib"))return ["En stock","available"];return ["Consultar","unknown"];}
    grid.innerHTML=list.map(p=>productCardMarkup(p,{statusFn:filteredStatus,productDataAttr:'data-catalog-product',cartAttr:'data-product-cart',whatsAttr:'data-product-wa'})).join("");
    grid.querySelectorAll("[data-catalog-product]").forEach(card=>{
      const open=()=>{const p=list.find(x=>String(x.id)===card.dataset.catalogProduct);if(p)openProductInfo(p);};
      card.addEventListener("click",e=>{if(e.target.closest("[data-product-cart], [data-product-wa]"))return;open();});
      card.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!e.target.closest("[data-product-cart], [data-product-wa]")){e.preventDefault();open();}});
    });
    grid.querySelectorAll("[data-product-cart]").forEach(b=>b.addEventListener("click",()=>{if(window.JIMPORT_CART_ADD){window.JIMPORT_CART_ADD(b.dataset.productCart);b.textContent="✓ Añadido al pedido";setTimeout(()=>b.textContent="＋ Añadir al pedido",1600);}else alert("El pedido todavía está cargando. Inténtalo nuevamente.");}));
    if(!list.length)grid.innerHTML='<div class="empty">No hay productos para esta selección. <button type="button" id="emptyReset" class="clear-filters">Elegir otra marca o categoría</button></div>';
    document.getElementById("emptyReset")?.addEventListener("click",clearFilters);
    status.textContent=q?`Resultados de búsqueda: ${list.length} producto(s) encontrado(s)`:`Mostrando ${list.length} de ${products.length} productos disponibles`;
    renderHero();
  }
  // La portada usa exclusivamente las fotografías registradas en Supabase.
  function renderShowcaseProducts(){
    const target=document.getElementById('jpShowcaseTrack');
    if(!target) return;
    const allProducts=uniqueProducts(products.filter(p=>p.active!==false));
    if(!allProducts.length){
      target.innerHTML='<p class="showcase-loading">Explora nuestros productos en el catálogo</p>';
      return;
    }
    const ordered=allProducts.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'es'));
    const renderCard=(p, hidden=false)=>{
      const state=String(p.stock||'').toLowerCase().includes('agot')?'Agotado':(String(p.stock||'').toLowerCase().includes('lleg')||String(p.stock||'').toLowerCase().includes('pedido')?'Llegando':'Disponible');
      const img=p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="jp-showcase-image-placeholder" aria-hidden="true">✦</div>`;
      return `<article class="jp-showcase-card jp-showcase-product-card" data-showcase-product="${esc(p.id)}" ${hidden?'aria-hidden="true"':''}><a class="jp-showcase-wa" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(p.name)} por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a>
        <div class="jp-showcase-visual">${img}</div>
        <div class="jp-showcase-copy"><span class="jp-showcase-brand">${esc(p.brand||'JIMPORT')}</span><b>${esc(p.name)}</b><small>${esc(p.model||state)}</small></div><div class="jp-showcase-pricing">${blackFridayProductPrice(p)}</div>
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
      if(ev.key==='Enter' || ev.key===' '){ev.preventDefault(); const p=ordered.find(x=>String(x.id)===String(card.dataset.showcaseProduct)); if(p)openProductInfo(p);}
    }));
    target.querySelectorAll('.jp-showcase-card').forEach(card=>card.setAttribute('tabindex','0'));
  }
  let teaserTimer=null, teaserPosition=0;

  function renderCatalogTeasers(){
    const el=document.getElementById("catalogTeasers"); if(!el)return;
    const withImages=products.filter(p=>p.active!==false);
    el.hidden=Boolean(brandFilter.value || categoryFilter?.value || search.value.trim());
    if(teaserTimer){clearInterval(teaserTimer);teaserTimer=null;}
    if(!withImages.length){el.innerHTML='<p class="catalog-teaser-empty">Todavía no hay productos publicados en el catálogo.</p>';return;}
    const ordered=[...withImages].sort((a,b)=>norm(a.brand).localeCompare(norm(b.brand),'es') || norm(a.name).localeCompare(norm(b.name),'es'));
    teaserPosition=0;
    el.innerHTML=`<p class="catalog-teaser-title">Todos nuestros productos · ${ordered.length} artículos. Explora el carrusel y selecciona cualquiera para ver sus características.</p><div class="teaser-carousel"><button class="teaser-arrow" type="button" data-teaser-dir="-1" aria-label="Productos anteriores">&#10094;</button><div class="catalog-teaser-row" aria-live="off"></div><button class="teaser-arrow" type="button" data-teaser-dir="1" aria-label="Productos siguientes">&#10095;</button></div><div class="teaser-progress" aria-hidden="true"><span></span></div>`;
    const row=el.querySelector('.catalog-teaser-row');
    function teaserStatus(p){const raw=String(p.stock||'').toLowerCase().trim();if(raw.includes('agot')||raw.includes('sin stock'))return ['Agotado','out'];if(raw.includes('lleg')||raw.includes('próxim')||raw.includes('proxim')||raw.includes('pedido'))return ['Llegando','coming'];if(raw.includes('stock')||raw.includes('disponib'))return ['En stock','available'];return ['Consultar','unknown'];}
    const visibleCount=()=>12;
    function normalizePosition(){const perPage=visibleCount();const maxStart=Math.max(0,Math.ceil(ordered.length/perPage)-1)*perPage;if(teaserPosition>maxStart)teaserPosition=maxStart;}
    function paint(){const perPage=visibleCount();normalizePosition();const count=Math.min(perPage,Math.max(0,ordered.length-teaserPosition));row.innerHTML=ordered.slice(teaserPosition,teaserPosition+count).map(p=>productCardMarkup(p,{statusFn:teaserStatus,productDataAttr:'data-teaser-product',cartAttr:'data-teaser-cart',whatsAttr:'data-teaser-wa'})).join('');const totalPages=Math.max(1,Math.ceil(ordered.length/perPage));const currentPage=Math.floor(teaserPosition/perPage)+1;el.querySelector('.teaser-progress span').style.width=`${100*currentPage/totalPages}%`;row.querySelectorAll('[data-teaser-product]').forEach(card=>{const open=()=>{const p=ordered.find(x=>String(x.id)===card.dataset.teaserProduct);if(p)openProductInfo(p);};card.addEventListener('click',e=>{if(e.target.closest('[data-teaser-cart], [data-teaser-wa]'))return;open();});card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-teaser-cart], [data-teaser-wa]')){e.preventDefault();open();}});});row.querySelectorAll('[data-teaser-cart]').forEach(b=>b.addEventListener('click',()=>{if(window.JIMPORT_CART_ADD){window.JIMPORT_CART_ADD(b.dataset.teaserCart);b.textContent='✓ Añadido al pedido';setTimeout(()=>b.textContent='Añadir al pedido',1600);}else alert('El pedido todavía está cargando. Inténtalo nuevamente.');}));}
    let turning=false;
    const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
    function step(dir){
      if(turning)return;
      turning=true;
      const perPage=visibleCount();
      const maxStart=Math.max(0,Math.ceil(ordered.length/perPage)-1)*perPage;
      const nextPosition=dir>0?(teaserPosition+perPage>maxStart?0:teaserPosition+perPage):(teaserPosition===0?maxStart:Math.max(0,teaserPosition-perPage));
      if(reduceMotion.matches){teaserPosition=nextPosition;paint();turning=false;return;}
      row.classList.remove('wave-out','wave-in');
      row.style.setProperty('--wave-direction',dir>0?'1':'-1');
      row.classList.add('wave-out');
      setTimeout(()=>{
        teaserPosition=nextPosition;
        paint();row.classList.remove('wave-out');row.classList.add('wave-in');
        setTimeout(()=>{row.classList.remove('wave-in');turning=false;},320);
      },220);
    }
    function autoplay(){clearInterval(teaserTimer);teaserTimer=null;}
    el.querySelectorAll('[data-teaser-dir]').forEach(b=>b.addEventListener('click',()=>{step(Number(b.dataset.teaserDir));}));
    if(el._resizeHandler){window.removeEventListener('resize',el._resizeHandler);el._resizeHandler=null;}
    paint();autoplay();
  }
  
  function applySeasonalCampaignTheme(){
    const hero=document.getElementById('jpBlackFridayHero');
    if(!hero) return;
    const r=JCampaign.get(blackFridayCampaign), title=campaignLabel();
    hero.setAttribute('aria-label',title); hero.querySelector('.jp-kicker').textContent='JIMPORT · '+title;
    hero.querySelector('.jp-bf-badge').textContent=r[5]+' '+title;
    hero.querySelector('h1').innerHTML='<span class="jp-hero-brands">Tecnología premium</span><span class="jp-bf-head">'+esc(title)+'</span><em>Encuentra tu próxima compra</em>';
    hero.querySelector('p').textContent='Descubre nuestra selección de tecnología UGREEN, ANKER y más.';
    hero.querySelector('.jp-bf-note').textContent='Precios vigentes según la modalidad seleccionada.';
    
  }
function renderHero(){
    const standard=document.getElementById('jpStandardHero');
    const blackFriday=document.getElementById('jpBlackFridayHero');
    const liveHero=document.getElementById('jpLiveHero');
    const liveActive=displayPriceMode==='live'&&!blackFridayEnabled;
    const weeklyHome=JCampaign.expired(campaignState);
    if(standard){standard.hidden=blackFridayEnabled||liveActive;const copy=standard.querySelector('.jp-hero-copy');if(weeklyHome){copy.querySelector('.jp-kicker').textContent='JIMPORT · SELECCIÓN SEMANAL';copy.querySelector('h1').innerHTML='<span class="jp-hero-brands">Ofertas de la semana</span><em>Tecnología premium</em>';copy.querySelector('p').textContent='Descubre las promociones semanales disponibles y nuestro catálogo a precio público.';const a=copy.querySelector('.jp-main-cta');a.href='#ofertas-semana';a.textContent='Ver ofertas de la semana →';}else{copy.querySelector('.jp-kicker').textContent='JIMPORT · TECNOLOGÍA Y ACCESORIOS';copy.querySelector('h1').innerHTML='<span class="jp-hero-brands">UGREEN <b>&amp; ANKER</b></span><span class="jp-hero-subhead">Tecnología premium</span><em>para tu día a día</em>';copy.querySelector('p').textContent='Cargadores, hubs, power banks, audio y más. Conecta, carga y disfruta tu tecnología.';const a=copy.querySelector('.jp-main-cta');a.href='#productos';a.textContent='Ver catálogo →';}}
    if(blackFriday)blackFriday.hidden=!blackFridayEnabled;
    if(liveHero)liveHero.hidden=!liveActive;applySeasonalCampaignTheme();
    if(liveActive){renderLiveHero();if(heroTimer){clearInterval(heroTimer);heroTimer=null;}return;}
    if(!blackFridayEnabled){
      const featured=products.filter(p=>p.active!==false && !promotedProductIds.has(String(p.id)));
      const visual=document.getElementById('heroProductVisual'), name=document.getElementById('heroProductName'), brand=document.getElementById('heroProductBrand'), dots=document.getElementById('heroDots');
      if(visual&&name&&brand&&dots){
        if(!featured.length){visual.innerHTML='<div class="device">✦</div>';name.textContent='Tecnología para tu día a día';brand.textContent='UGREEN · Anker';dots.innerHTML='';}
        else{
          heroIndex=((heroIndex%featured.length)+featured.length)%featured.length;const p=featured[heroIndex];
          visual.innerHTML=p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" onerror="this.outerHTML='<div class=&quot;device&quot;>✦</div>'">`:'<div class="device">✦</div>';
          name.textContent=p.name+(p.stock==='Agotado'?' · Agotado':'');brand.textContent=`${p.brand||'JIMPORT'} · ${displayPriceText(p)}`;
          dots.innerHTML=featured.map((_,i)=>`<button type="button" class="hero-dot ${i===heroIndex?'active':''}" data-index="${i}" aria-label="Ver producto ${i+1}"></button>`).join('');
          dots.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{heroIndex=Number(b.dataset.index);renderHero();restartHero();}));
        }
      }
      if(heroTimer){clearInterval(heroTimer);heroTimer=null;}
      return;
    }
    const discounted=uniqueProducts(products.filter(p=>p.active!==false)).filter(p=>blackFridayDiscount(p)>0).sort((a,b)=>blackFridayPrice(a)-blackFridayPrice(b));
    const topDiscount=document.getElementById('heroTopDiscount');
    const dealCount=document.getElementById('heroDealCount');
    const track=document.getElementById('heroBlackFridayTrack');
    if(topDiscount) topDiscount.textContent=discounted.length?`Hasta ${Math.max(...discounted.map(blackFridayDiscount))}% OFF`:'Precios especiales';
    if(dealCount) dealCount.textContent=`${discounted.length} ofertas con ahorro verificado`;
    if(!track)return;
    const featured=(discounted.length?discounted:uniqueProducts(products.filter(p=>p.active!==false))).slice(0,6);
    if(!featured.length){track.innerHTML='<p class="showcase-loading">No hay productos publicados para mostrar.</p>';return;}
    track.innerHTML=featured.map(p=>{
      const discount=blackFridayDiscount(p), regular=blackFridayRegularPrice(p), sale=blackFridayPrice(p);
      return `<article class="jp-bf-card" data-bf-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver oferta de ${esc(p.name)}"><a class="jp-card-wa-fab" data-bf-wa="${esc(p.id)}" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(p.name)} por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a>${discount?`<span class="jp-bf-card-badge">-${discount}%</span>`:''}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="jp-bf-card-placeholder">✦</div>`}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3>${esc(p.name)}</h3>${discount?`<p class="jp-bf-card-prices"><del>${money(regular)}</del><strong>${money(sale)}</strong></p><span class="jp-bf-card-save">${esc(campaignLabel())}</span><span class="jc-clock" data-jc-global></span>`:`<p class="jp-bf-card-prices"><strong>${displayPriceText(p)}</strong></p><span class="jp-bf-card-save">Precio especial</span>${campaignReferenceMarkup(p)}`}<a class="jp-card-wa-button" data-bf-wa="${esc(p.id)}" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer">WhatsApp</a></div></article>`;
    }).join('');
    track.querySelectorAll('[data-bf-product]').forEach(card=>{
      const open=()=>{const p=featured.find(x=>String(x.id)===card.dataset.bfProduct);if(p)openProductInfo(p);};
      card.addEventListener('click',e=>{if(e.target.closest('[data-bf-wa]'))return;open();});card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-bf-wa]')){e.preventDefault();open();}});
    });
  }
  function renderLiveHero(){
    const active=uniqueProducts(products.filter(p=>p.active!==false));
    const count=document.getElementById('heroLiveCount'),track=document.getElementById('heroLiveTrack');
    if(count)count.textContent=`${active.length} disponibles`;
    if(!track)return;
    const featured=active.filter(p=>livePrice(p)>0).slice(0,6);
    if(!featured.length){track.innerHTML='<p class="showcase-loading">No hay productos con precios disponibles.</p>';return;}
    track.innerHTML=featured.map(p=>{const d=liveDiscount(p),price=livePrice(p);return `<article class="jp-bf-card jp-live-card" data-live-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver ${esc(p.name)} con precio LIVE"><a class="jp-card-wa-fab" data-live-wa="${esc(p.id)}" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(p.name)} por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a>${liveShowDiscount&&d>0?`<span class="jp-bf-card-badge">-${d}%</span>`:''}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:'<div class="jp-bf-card-placeholder">✦</div>'}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3>${esc(p.name)}</h3><p class="jp-bf-card-prices">${liveShowDiscount&&d>0?`<del>${money(retailPrice(p))}</del>`:''}<strong>${money(price)}</strong></p><span class="jp-bf-card-save">PRECIO LIVE</span><a class="jp-card-wa-button" data-live-wa="${esc(p.id)}" href="${productWhatsappHref(p)}" target="_blank" rel="noopener noreferrer">WhatsApp</a></div></article>`;}).join('');
    track.querySelectorAll('[data-live-product]').forEach(card=>{const open=()=>{const p=featured.find(x=>String(x.id)===card.dataset.liveProduct);if(p)openProductInfo(p);};card.addEventListener('click',e=>{if(e.target.closest('[data-live-wa]'))return;open();});card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-live-wa]')){e.preventDefault();open();}});});
  }
  function stepHero(dir){}
  function restartHero(){if(heroTimer)clearInterval(heroTimer);heroTimer=null;}
  document.getElementById('heroPrev')?.addEventListener('click',()=>stepHero(-1));document.getElementById('heroNext')?.addEventListener('click',()=>stepHero(1));

  let promotions = [], promoIndex = 0, promoTimer = null;
  async function loadPromotions(){
    if(!client){ initPromoControls(); return; }
    const {data,error}=await client.from("promotions").select("*").eq("active",true).order("created_at",{ascending:false});
    if(error){ console.warn("Promociones: ejecuta el bloque actualizado de schema.sql en Supabase.",error); initPromoControls(); return; }
    const now=Date.now();
    promotions=(data||[]).filter(p=>(!p.start_at||new Date(p.start_at).getTime()<=now)&&(!p.end_at||new Date(p.end_at).getTime()>=now));
    promotedProductIds=new Set(promotions.filter(p=>p.product_id).map(p=>String(p.product_id))); renderPromotion(); initPromoControls(); render();
  }
  const moneyPromo=n=>new Intl.NumberFormat("es-EC",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n));
  function showPromotionInfo(p){
    let dlg=document.getElementById('jimportPromotionInfoDialog');
    if(!dlg){dlg=document.createElement('dialog');dlg.id='jimportPromotionInfoDialog';dlg.className='jimport-product-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});}
    const promoDiscount=blackFridayEnabled?blackFridayPromoDiscount(p):0;
    const price=p.sale_price!=null?`${promoDiscount?`<span class="bf-discount-badge">-${promoDiscount}% ${esc(campaignLabel())}</span>`:''}<strong class="jimport-dialog-price">${moneyPromo(p.sale_price)}</strong>`:'';
    const old=p.sale_price!=null?`<p class="jimport-dialog-model"><del>${moneyPromo(p.regular_price??p.sale_price)}</del></p>`:'';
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
    const promoWhatsapp=whatsappHref;

    slide.innerHTML=`<div class="promo-art"><img src="${esc(p.image_url)}" alt="${esc(p.title)}" loading="lazy" onerror="this.style.display='none'"><a class="jp-card-wa-fab promo-wa-fab" data-promo-wa="1" href="${promoWhatsapp}" target="_blank" rel="noopener noreferrer" aria-label="Consultar promoción por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a><div class="promo-orbit"></div></div><div class="promo-copy"><span class="promo-kicker">JIMPORT · OFERTA ESPECIAL</span><h3>${esc(p.title)}</h3>${p.end_at?`<span class="jc-clock" data-jc-end="${esc(p.end_at)}"></span>`:""}<p class="promo-hint">Pulsa la promoción para ver su descripción y detalles</p>${p.sale_price!=null?`<p class="promo-price">${blackFridayEnabled&&blackFridayPromoDiscount(p)>0?`<span class="bf-discount-badge">-${blackFridayPromoDiscount(p)}% ${esc(campaignLabel())}</span>`:""}<del>${p.regular_price!=null?esc(moneyPromo(p.regular_price)):""}</del> <strong>${esc(moneyPromo(p.sale_price))}</strong></p>`:""}<a class="jp-card-wa-button promo-wa-button" data-promo-wa="1" href="${promoWhatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp</a></div>`;
    slide.style.cursor='pointer';
    slide.onclick=e=>{if(e.target.closest('[data-promo-wa]'))return;showPromotionInfo(p);};
    slide.setAttribute('role','button');slide.setAttribute('tabindex','0');
    slide.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showPromotionInfo(p);}};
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
  const allReviewsButton=document.getElementById('jmReadAllReviews');
  const allReviewsDialog=document.getElementById('jmAllReviewsDialog');
  allReviewsDialog?.querySelector('[data-close-reviews]')?.addEventListener('click',()=>allReviewsDialog.close());
  allReviewsDialog?.addEventListener('click',e=>{if(e.target===allReviewsDialog)allReviewsDialog.close();});
  allReviewsButton?.addEventListener('click',async()=>{
    if(!allReviewsDialog||!client)return;
    const list=allReviewsDialog.querySelector('.jm-all-review-list');
    list.textContent='Cargando comentarios…';allReviewsDialog.showModal();
    try{
      const all=[];const pageSize=200;
      for(let offset=0;;offset+=pageSize){
        const {data,error}=await client.from('reviews').select('name,rating,comment,created_at,verified_purchase').eq('approved',true).order('created_at',{ascending:false}).range(offset,offset+pageSize-1);
        if(error)throw error;
        all.push(...(data||[]));if(!data||data.length<pageSize)break;
      }
      list.innerHTML=all.length?all.map(r=>{
        const rating=Math.max(1,Math.min(5,Math.round(Number(r.rating)||1)));
        const raw=String(r.comment||'');const match=raw.match(/^\[CIUDAD: ([^\]\r\n]{1,60})\]\n/);
        return `<article class="jm-all-review"><div class="jm-all-review-head"><strong>${esc(r.name||'Cliente')}</strong>${r.verified_purchase?'<small class="jm-all-verified">✓ Compra verificada</small>':''}</div><span class="jm-op-stars" aria-label="${rating} de 5 estrellas">${'★'.repeat(rating)}${'☆'.repeat(5-rating)}</span>${match?`<small class="jm-all-city">${esc(match[1])}</small>`:''}<p>${esc(match?raw.slice(match[0].length):raw)}</p></article>`;
      }).join(''):'Todavía no hay comentarios publicados.';
    }catch(e){list.textContent='No se pudieron cargar los comentarios. Cierra la ventana e inténtalo nuevamente.';}
  });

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
  const runCatalogSearch=()=>{render();if(search.value.trim()){document.getElementById("status")?.scrollIntoView({behavior:"smooth",block:"start"});}};
  document.getElementById("jimportSearchButton")?.addEventListener("click",runCatalogSearch);
  search.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();search.blur();runCatalogSearch();}});
  window.addEventListener('popstate',()=>{
    const productId=new URLSearchParams(location.search).get('producto');
    const dlg=document.getElementById('jimportProductInfoDialog');
    if(productId){const product=products.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
    else if(dlg?.open)dlg.close();else restoreHomeSEO();
  });
  search.addEventListener("input",render); brandFilter.addEventListener("change",render); categoryFilter?.addEventListener("change",render);
  load().then(()=>{
    restartHero();
    const productId=new URLSearchParams(location.search).get('producto');
    if(productId){const product=products.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
  });
  loadPromotions();
})();

/* OFERTAS DE LA SEMANA · flyer público JIMPORT */
(()=>{
  'use strict';
  const cfg=window.JIMPORT_CONFIG||{};
  const db=window.supabase?.createClient?.(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  const section=document.getElementById('ofertas-semana');
  const grid=document.getElementById('weeklyOfferGrid');
  if(!db||!section||!grid)return;

  const money=n=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n||0));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Mantiene exactamente la misma fórmula que el catálogo público:
  // Público = price; Mayorista = wholesale_price con el mismo fallback del catálogo;
  // LIVE = promedio entero entre público y mayorista.
  const retailPrice=p=>Number(p?.price||0);
  const wholesalePrice=p=>Number(p?.wholesale_price??p?.price??0);
  const livePrice=p=>{
    const retail=retailPrice(p),wholesale=wholesalePrice(p);
    return retail>0&&wholesale>0?Math.floor((retail+wholesale)/2):(retail||wholesale||0);
  };
  const getPrice=(p,mode)=>{
    const value=mode==='wholesale'?wholesalePrice(p):mode==='live'?livePrice(p):retailPrice(p);
    return Number.isFinite(value)&&value>0?value:null;
  };
  const modeLabel=mode=>mode==='wholesale'?'PRECIO POR MAYOR':'PRECIO AL PÚBLICO';
  let loading=false;

  async function loadWeeklyOffers(){
    if(loading)return;
    loading=true;
    try{
      const [offersResult,productsResult,settingsResult]=await Promise.all([
        db.from('jimport_weekly_offers').select('*').eq('active',true),
        // No filtrar active=true: el catálogo conserva productos antiguos sin ese campo.
        db.from('products').select('*'),
        db.from('jimport_store_settings').select('*').eq('id','main').maybeSingle()
      ]);
      if(offersResult.error)throw offersResult.error;
      if(productsResult.error)throw productsResult.error;

      const now=Date.now();
      const fallbackMode=JCampaign.mode(settingsResult.data);
      const products=(productsResult.data||[]).filter(p=>p.active!==false);
      const productById=new Map(products.map(p=>[String(p.id),p]));
      const activeOffers=(offersResult.data||[])
        .filter(o=>(!o.starts_at||new Date(o.starts_at).getTime()<=now)&&(!o.ends_at||new Date(o.ends_at).getTime()>now))
        .map(o=>({offer:o,product:productById.get(String(o.product_id))}))
        .filter(x=>x.product);

      const cards=activeOffers.map(({offer,product},index)=>{
        const mode=['retail','wholesale','live'].includes(offer.price_mode)?offer.price_mode:fallbackMode;
        const catalogPrice=getPrice(product,mode);
        const basePrice=Number(offer.custom_price??catalogPrice);
        if(!Number.isFinite(basePrice)||basePrice<=0)return '';
        const discount=Math.max(1,Math.min(90,Number(offer.discount_percent)||15));
        // Igual que Black Friday: el precio seleccionado del catálogo es el precio especial;
        // el precio anterior se reconstruye sumando el porcentaje y redondeando hacia arriba.
        const previousPrice=JCampaign.verified(product,basePrice,discount);
        const actualDiscount=JCampaign.saving(basePrice,previousPrice);
        const image=product.image_url
          ?`<img src="${esc(product.image_url)}" alt="${esc(product.name)}" loading="lazy">`
          :'<span class="weekly-image-fallback">J</span>';
        const wa=String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'');
        let photoUrl=""; try { if(product.image_url){const u=new URL(product.image_url,location.href);if(["http:","https:"].includes(u.protocol))photoUrl=u.href;} }catch{}
        const message=`Hola JIMPORT, deseo consultar Ofertas de la Semana.\nProducto: ${product.name}\nMarca: ${product.brand||"JIMPORT"}\nModelo: ${product.model||"No indicado"}\nPrecio especial: ${money(basePrice)}${photoUrl?"\n📷 Fotografía: "+photoUrl:""}\n¿Me confirman disponibilidad?`;
        const href=wa?`https://wa.me/${wa}?text=${encodeURIComponent(message)}`:'#contacto';
        return `<article class="weekly-offer-card weekly-flyer-card weekly-carousel-card" data-weekly-product="${esc(product.id)}" tabindex="0" role="button" aria-label="Ver características de ${esc(product.name)}" style="--weekly-card-order:${index}">
          <div class="weekly-card-image">${image}
            ${actualDiscount?`<span class="weekly-card-badge">-${actualDiscount}%</span>`:""}
            <span class="weekly-card-ribbon">OFERTA SEMANAL</span>
            <span class="weekly-card-index">${String(index+1).padStart(2,'0')}</span>
          </div>
          <div class="weekly-card-content">${offer.ends_at?`<small class="jc-clock" data-jc-end="${esc(offer.ends_at)}"></small>`:""}
            <small>${esc(product.brand||'JIMPORT')}</small>
            <h3>${esc(product.name)}</h3>
            <p class="weekly-card-model">${esc(product.model||product.category||'Tecnología seleccionada')}</p>
            <div class="weekly-card-prices">${actualDiscount?`<del>${money(previousPrice)}</del>`:""}<strong>${money(basePrice)}</strong></div>
            <a href="${href}" ${wa?'target="_blank" rel="noopener noreferrer"':''}>Consultar oferta <span>↗</span></a>
          </div>
        </article>`;
      }).filter(Boolean);

      if(!cards.length){
        section.hidden=true;
        grid.innerHTML='';
        return;
      }
      const loopCards=cards.join('');
      grid.classList.add('weekly-carousel-track');
      grid.innerHTML=`<div class="weekly-carousel-run">${loopCards}${loopCards}</div>`;
      const run=grid.querySelector('.weekly-carousel-run');
      run?.querySelectorAll('[data-weekly-product]').forEach(card=>{
        const open=()=>{
          const product=productById.get(String(card.dataset.weeklyProduct));
          if(product&&typeof window.JIMPORT_OPEN_PRODUCT_INFO==='function')window.JIMPORT_OPEN_PRODUCT_INFO(product);
          else document.getElementById('productos')?.scrollIntoView({behavior:'smooth'});
        };
        card.addEventListener('click',e=>{if(e.target.closest('a'))return;open();});
        card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
      });
      section.hidden=false;
    }catch(error){
      console.error('JIMPORT: no se pudieron cargar Ofertas de la Semana',error);
      section.hidden=true;
    }finally{
      loading=false;
    }
  }

  loadWeeklyOffers();
  // Mantiene las ofertas sincronizadas si el administrador las modifica mientras la tienda está abierta.
  setInterval(()=>{if(!document.hidden)loadWeeklyOffers();},60000);
  window.addEventListener('focus',loadWeeklyOffers);window.addEventListener('jimport:campaign-ended',loadWeeklyOffers);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadWeeklyOffers();});
})();
