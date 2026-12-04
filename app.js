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
  ["headerWhatsapp","contactWhatsapp","floatWhatsapp"].forEach(id => { const el=document.getElementById(id); el.href=wa(); });
  document.getElementById("year").textContent = new Date().getFullYear();
  let rawProducts = [], products = [], heroIndex = 0, heroTimer = null, promotedProductIds = new Set(), displayPriceMode = "retail", blackFridayEnabled = false, blackFridayPercent = 6, liveShowDiscount = true;
  let campaignName = "Black Friday";
  const effectiveMode=p=>p.__weeklyOffer&&campaignName==='Ofertas de la Semana'&&campaignApplies(p)?(weeklyOptions[String(p.id)]?.mode||displayPriceMode):displayPriceMode;
  const effectivePercent=p=>campaignName==='Ofertas de la Semana'?0:blackFridayPercent;
  const basePrice = p => effectiveMode(p) === "wholesale" ? Number(p.wholesale_price ?? p.price ?? 0) : effectiveMode(p) === "live" ? livePrice(p) : Number(p.price || 0);
  const displayPrice = p => basePrice(p);
  const displayPriceText = p => money(displayPrice(p));
  const retailPrice = p => Number(p?.price || 0);
  const livePrice = p => { const r=retailPrice(p), w=Number(p?.wholesale_price ?? p?.price ?? 0); return r>0 && w>0 ? Math.floor((r+w)/2) : (r||w||0); };
  const liveDiscount = p => { const r=retailPrice(p), l=livePrice(p); return r>0 && l<r ? Math.round((r-l)/r*100) : 0; };
  const livePriceMarkup = p => { const l=livePrice(p), d=liveDiscount(p); return `<strong class="teaser-price jp-live-price">${money(l)}</strong>${liveShowDiscount&&d>0?`<span class="jp-live-discount">-${d}% LIVE</span>`:""}`; };
  const wholesalePrice = p => Number(p?.wholesale_price ?? p?.price ?? 0);
  // Black Friday es una capa visual sobre el modo seleccionado: NO cambia los precios guardados.

  let campaignScope='all',campaignIds=new Set(),weeklyIds=new Set(),weeklyOptions={},campaignEnd=null;
  const campaignApplies=p=>blackFridayEnabled&&(campaignName==='Ofertas de la Semana'?!!p.__weeklyOffer&&weeklyIds.has(String(p.id)):campaignScope!=='selected'||campaignIds.has(String(p.id)));
  function tickCampaign(){const box=document.getElementById('jpCountdown');const left=campaignEnd?Date.parse(campaignEnd)-Date.now():0;box.hidden=!(blackFridayEnabled&&left>0);if(left>0){let n=Math.ceil(left/1000);document.getElementById('jpCountdownTitle').textContent=campaignName+' · Termina en';document.getElementById('jpCountdownDigits').textContent=[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(' : ');}else if(campaignEnd&&blackFridayEnabled){syncOpenPagePrices();}}
  setInterval(tickCampaign,1000);
  function renderWeekly(){const section=document.getElementById('jpWeekly'),track=document.getElementById('jpWeeklyTrack');const list=uniqueProducts(rawProducts.filter(p=>p.active!==false&&weeklyIds.has(String(p.id))));section.hidden=!list.length||!blackFridayEnabled||campaignName!=='Ofertas de la Semana';if(section.hidden){track.replaceChildren();return;}const cards=list.map(p=>({...p,__weeklyOffer:true})).map(p=>`<article tabindex="0" role="button" class="jp-week-card" data-week-id="${esc(p.id)}" aria-label="Ver oferta de ${esc(p.name)}"><div class="jp-week-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:'✦'}</div><div class="jp-week-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3>${esc(p.name)}</h3><strong class="jp-week-cost">${displayPriceText(p)}</strong><span class="jp-week-offer">⚡ Precio especial</span></div>${productWa(p)}</article>`).join('');const group=cards.repeat(Math.max(1,Math.ceil(12/Math.max(1,list.length))));track.innerHTML=`<div class="jp-week-group">${group}</div><div class="jp-week-group" aria-hidden="true">${group}</div>`;track.querySelectorAll('[data-week-id]').forEach(b=>{const open=e=>{if(e.target.closest('a'))return;const p=list.find(x=>String(x.id)===b.dataset.weekId);if(p)openProductInfo({...p,__weeklyOffer:true});};b.onclick=open;b.onkeydown=e=>{if(e.target===b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(e);}};});}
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
  async function load() {
    if (!client) { products=[]; status.textContent="No se pudo conectar con el catálogo. Comprueba config.js."; render(); return; }
    try {
      await refreshPriceSettings();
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
  // Potencia exacta del producto, no números de SKU ni menciones de compatibilidad.
  function searchable(v){return norm(v).replace(/(\d+(?:[.,]\d+)?)\s*(?:vatios?|watts?|w)(?![a-z])/g,(_,n)=>n.replace(',','.')+'w').replace(/[^a-z0-9.]+/g,' ').replace(/\.(?!\d)|(?<!\d)\./g,' ').trim();}
  function matchesSearch(p, query){
    const fields=[p.name,p.brand,p.model,p.description,p.category,p.sku,p.specifications,p.features,p.codigo,p.code];
    const content=searchable(fields.filter(v=>typeof v==='string'||typeof v==='number').join(' '));
    const tokens=content.split(/\s+/);
    const identity=searchable([p.name,p.model].filter(Boolean).join(' '));
    const powers=new Set([...identity.matchAll(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)w(?=$|[^a-z0-9])/g)].map(m=>Number(m[1])));
    // If the title has no rating, use only explicitly labeled maximum/total power.
    if(!powers.size){
      const details=norm([p.description,p.specifications,p.features].filter(v=>typeof v==='string').join(' '));
      const m=details.match(/(?:potencia\s+(?:maxima|total)|(?:maximum|max|total)\s+(?:output\s+)?power)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:w(?:atts?)?|vatios?)\b/);
      if(m)powers.add(Number(m[1].replace(',','.')));
    }
    const stopWords=new Set(['busco','buscar','quiero','necesito','me','un','una','unos','unas','de','del','el','la','los','las','con','para','por','favor','que','tenga','tienen','tiene','producto','productos','algun','alguna']);
    const terms=searchable(query).split(/\s+/).filter(term=>term&&!stopWords.has(term));
    return terms.every(term=>{
      if(/^\d+(?:\.\d+)?w?$/.test(term))return powers.has(Number(term.replace(/w$/,'')));
      if(/\d/.test(term))return tokens.includes(term);
      return tokens.some(t=>t.startsWith(term));
    });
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

  function visualStory(p,gallery){
    const custom=Array.isArray(p.detail_blocks)?p.detail_blocks:null;
    const lines=String(p.description||'').split(/\n+/).map(x=>x.trim()).filter(x=>x&&!/^https?:|^referencia de consulta$/i.test(x));
    const title=lines[0]||p.name; const body=lines.slice(1).filter(x=>! /^(Identificación del producto|Especificaciones técnicas|Compatibilidad y uso|Contenido del paquete)$/i.test(x));
    const blocks=custom??[{title,text:body.slice(0,3).join('\n'),image:gallery[0]},...gallery.slice(1).map((image,i)=>({title:i===0?'Conoce el producto':'Vista '+(i+2),text:'',image}))];
    return `<section class="jp-visual-story"><header><small>${esc(p.brand||'JIMPORT')} · TECNOLOGÍA PREMIUM</small><h2>${esc(p.name)}</h2></header>${blocks.filter(b=>b&&b.hidden!==true).map(b=>`<article>${b.title?`<h3>${esc(b.title)}</h3>`:''}${b.text?`<p>${esc(b.text)}</p>`:''}${/^https:\/\//i.test(b.image||'')?`<img src="${esc(b.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:''}</article>`).join('')}</section>`;
  }
  function editorialProductMarkup(p, gallery){
    const name=norm(p.name||''), cat=norm(p.category||'');
    const raw=String(p.description||'');
    const clean=t=>String(t).trim();
    const flatten=v=>!v?[]:Array.isArray(v)?v.flatMap(flatten):typeof v==='object'?Object.entries(v).flatMap(([k,x])=>flatten(x).map(t=>k+': '+t)):String(v).split(/\n+/).map(clean).filter(Boolean);
    const sections={};let key='Descripción';
    for(const line of flatten(raw)){if(/^(especificaciones técnicas|identificación del producto|compatibilidad y uso|contenido del paquete|referencia de consulta|beneficios|características principales)$/i.test(line)){key=line;continue;} (sections[key]??=[]).push(line);}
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
    return `<section class="jp-editorial jp-use"><header><small>GUÍA DE COMPRA</small><h4>${esc(profile[1])}</h4>${intro.map(t=>`<p>${esc(t)}</p>`).join('')}</header>${metrics.length?`<div class="jp-editorial-metrics">${metrics.map(([k,v])=>`<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}</div>`:''}<div class="jp-use-grid">${block('¿Para qué sirve?',profile[2])}${block('Compatibilidad y uso',[profile[3],...Object.entries(sections).filter(([k])=>/compatibilidad/i.test(k)).flatMap(([,v])=>v)])}${block('Ventajas del modelo',extra)}${block('Características registradas',facts)}${block('Contenido del paquete',Object.entries(sections).filter(([k])=>/contenido/i.test(k)).flatMap(([,v])=>v))}</div><section class="jp-editorial-spec"><h5>Identificación técnica</h5><dl>${[['Marca',p.brand],['Referencia',p.model],['Categoría',p.category],...metrics].filter(x=>x[1]).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section></section>`;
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
    dlg.dataset.currentProductId=String(p.id);
    dlg.dataset.weeklyOffer=String(!!p.__weeklyOffer);
    const priceBlock=productDialogPriceMarkup(p);
    const waPrice=whatsappProductPrice(p);
    const smart=smartProductCopy(p), gallery=productGallery(p);
    const galleryHtml=gallery.length?`<div class="jp-ai-gallery" aria-label="Fotografías del producto">${gallery.map((url,i)=>`<button type="button" class="jp-ai-photo ${i===0?'is-active':''}" data-gallery-index="${i}" aria-label="Ver fotografía ${i+1}"><img src="${esc(url)}" alt="${esc(p.name)} fotografía ${i+1}" loading="lazy" decoding="async"></button>`).join('')}</div>`:'<p class="jp-ai-no-photos">No hay fotografías adicionales registradas todavía.</p>';
    dlg.innerHTML=`<div class="jimport-dialog-head"><strong>Información del producto</strong><button type="button" aria-label="Cerrar características" class="jimport-dialog-close">✕</button></div><div class="jp-ai-main-photo">${gallery[0]?`<img id="jpAiMainPhoto" src="${esc(gallery[0])}" alt="${esc(p.name)}">`:'<div class="jp-ai-photo-empty">📦 Fotografía no disponible</div>'}</div>${galleryHtml}<h3>${esc(p.name)}</h3><p class="jimport-dialog-model">${esc(p.brand||'JIMPORT')} ${p.model?'· '+esc(p.model):''} ${p.category?'· '+esc(p.category):''}</p>${visualStory(p,gallery)}${editorialProductMarkup(p,gallery)}<div data-jp-current-price>${priceBlock}</div><button type="button" class="button jp-dialog-cart" id="jpDialogCart" ${/agot|sin stock/i.test(String(p.stock||''))?'disabled':''}>Añadir al carrito</button><a class="button" target="_blank" rel="noopener" href="${wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+waPrice+productPhoto(p))}">Consultar por WhatsApp ↗</a>`;
    const photo=dlg.querySelector('.jp-ai-main-photo'), thumbs=dlg.querySelector('.jp-ai-gallery'), heading=dlg.querySelector('h3'), model=dlg.querySelector('.jimport-dialog-model');
    const layout=document.createElement('div');layout.className='jp-detail-layout';const media=document.createElement('div');media.className='jp-detail-media';const info=document.createElement('div');info.className='jp-detail-info';photo.before(layout);layout.append(media,info);media.append(photo);if(thumbs)media.append(thumbs);info.append(heading,model);const stock=document.createElement('p');stock.className='jp-detail-stock';stock.textContent=/agot|sin stock/i.test(String(p.stock||''))?'Agotado':/lleg|pedido|próxim/i.test(String(p.stock||''))?'Próximamente / bajo consulta':/stock|disponib/i.test(String(p.stock||''))?'Disponible · confirma stock':'Consulta disponibilidad';info.append(stock);info.append(dlg.querySelector('[data-jp-current-price]'),dlg.querySelector('#jpDialogCart'),dlg.querySelector('a[href^="https://wa.me/"]'));const main=photo.querySelector('img');if(main){const zoom=document.createElement('button');zoom.type='button';zoom.className='jp-zoom';zoom.textContent='Ampliar fotografía';zoom.onclick=()=>{photo.classList.toggle('jp-zoomed');zoom.textContent=photo.classList.contains('jp-zoomed')?'Reducir fotografía':'Ampliar fotografía';};media.append(zoom);}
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
      const counter=dlg.querySelector('.jp-gallery-counter');if(counter)counter.textContent=`${galleryIndex+1} / ${gallery.length}`;
    };
    galleryButtons.forEach((btn,i)=>btn.addEventListener('click',()=>showGalleryImage(i)));
    if(photo&&gallery.length>1){
      const controls=document.createElement('div');controls.className='jp-gallery-controls';
      controls.innerHTML='<button type="button" class="jp-gallery-prev" aria-label="Fotografía anterior">‹</button><span class="jp-gallery-counter" aria-live="polite">1 / '+gallery.length+'</span><button type="button" class="jp-gallery-next" aria-label="Fotografía siguiente">›</button>';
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
    const list=uniqueProducts(products.filter(p=>p.active!==false&&(!q||matchesSearch(p,q))&&(!brand||norm(p.brand)===norm(brand))&&(!category||norm(p.category||"VARIOS")===norm(category))));
    renderDiscovery(list,categories);
    const filterKey=JSON.stringify([q,brand,category]);if(filterKey!==catalogFilterKey){catalogPage=0;catalogFilterKey=filterKey;}
    catalogPage=Math.min(catalogPage,Math.max(0,Math.ceil(list.length/catalogPageSize)-1));
    renderWeekly();tickCampaign();
    renderShowcaseProducts();
    grid.classList.add("catalog-same-design");
    function filteredStatus(p){const raw=String(p.stock||"").toLowerCase().trim();if(raw.includes("agot")||raw.includes("sin stock"))return ["Agotado","out"];if(raw.includes("lleg")||raw.includes("próxim")||raw.includes("proxim")||raw.includes("pedido"))return ["Llegando","coming"];if(raw.includes("stock")||raw.includes("disponib"))return ["En stock","available"];return ["Consultar","unknown"];}
    grid.innerHTML=list.slice(catalogPage*catalogPageSize,(catalogPage+1)*catalogPageSize).map(p=>`<article class="catalog-teaser catalog-teaser-clickable" data-catalog-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver descripción de ${esc(p.name)}">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:`<div class="catalog-teaser-image"><span class="placeholder-icon">✳</span></div>`}<span>${esc(p.name)}</span><small>${esc(p.brand)}</small>${blackFridayProductPrice(p)}<a class="jp-card-wa" target="_blank" rel="noopener noreferrer" aria-label="Consultar por WhatsApp" href="${esc(wa('Hola JIMPORT, deseo información sobre '+p.name+'\n'+whatsappProductPrice(p)+productPhoto(p)+'\n'+location.origin+location.pathname+'?producto='+encodeURIComponent(p.id)))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.7-.4-2.3.6.6-2.3-.4-.7A8 8 0 0 1 12 4zm-3 3c-.6 0-1.5 1-1.5 2.3 0 2.8 3.5 6.5 6.6 7.2 1.4.3 2.9-.6 3-1.6.1-.5-2.5-1.8-2.8-1.6l-1 1.1c-1.5-.6-3-2-3.5-3.5l.8-.9c.2-.3-.8-3-1.6-3z"/></svg></a><em class="teaser-stock teaser-stock--${filteredStatus(p)[1]}"><i class="teaser-stock-dot" aria-hidden="true"></i><span>${filteredStatus(p)[0]}</span></em></article>`).join("");
    grid.querySelectorAll("[data-catalog-product]").forEach(card=>{
      const open=()=>{const p=list.find(x=>String(x.id)===card.dataset.catalogProduct);if(p)openProductInfo(p);};
      card.addEventListener("click",e=>{if(e.target.closest("[data-product-cart],a"))return;open();});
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
    const allProducts=uniqueProducts(products.filter(p=>p.active!==false));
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
        <div class="jp-showcase-copy"><span class="jp-showcase-brand">${esc(p.brand||'JIMPORT')}</span><b>${esc(p.name)}</b><small>${esc(p.model||state)}</small><strong class="jp-showcase-price">${esc(displayPriceText(p))}</strong>${blackFridayEnabled&&blackFridayDiscount(p)>0?`<span class="bf-discount-badge">-${blackFridayDiscount(p)}% ${esc(campaignName.toUpperCase())}</span>`:''}</div>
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
      return `<article class="jp-bf-card" data-bf-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver oferta de ${esc(p.name)}">${discount?`<span class="jp-bf-card-badge">-${discount}%</span>`:''}${productWa(p)}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="jp-bf-card-placeholder">✦</div>`}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3>${esc(p.name)}</h3>${discount?`<p class="jp-bf-card-prices"><del>${money(regular)}</del><strong>${money(sale)}</strong></p><span class="jp-bf-card-save">${esc(campaignName.toUpperCase())}</span>`:`<p class="jp-bf-card-prices"><strong>${displayPriceText(p)}</strong></p><span class="jp-bf-card-save">Precio especial</span>`}</div></article>`;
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
    track.innerHTML=featured.map(p=>{const d=liveDiscount(p),price=livePrice(p);return `<article class="jp-bf-card jp-live-card" data-live-product="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver ${esc(p.name)} con precio LIVE">${false?`<span class="jp-bf-card-badge">-${d}%</span>`:''}${productWa(p)}<div class="jp-bf-card-media">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:'<div class="jp-bf-card-placeholder">✦</div>'}</div><div class="jp-bf-card-copy"><small>${esc(p.brand||'JIMPORT')}</small><h3>${esc(p.name)}</h3><p class="jp-bf-card-prices">${liveShowDiscount&&d>0?`<del>${money(retailPrice(p))}</del>`:''}<strong>${money(price)}</strong></p><span class="jp-bf-card-save">PRECIO LIVE</span></div></article>`;}).join('');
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
    if(productId){const product=products.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
    else if(dlg?.open)dlg.close();else restoreHomeSEO();
  });
  document.getElementById("jpQuickSearch")?.addEventListener("click",()=>search.focus());
  search.addEventListener("focus",render);
  document.addEventListener("click",e=>{if(!e.target.closest(".jimport-search-box"))document.getElementById("jpSuggestions").hidden=true;});
  search.addEventListener("input",render); brandFilter.addEventListener("change",render); categoryFilter?.addEventListener("change",render);
  load().then(()=>{
    restartHero();
    const productId=new URLSearchParams(location.search).get('producto');
    if(productId){const product=products.find(item=>String(item.id)===productId);if(product)openProductInfo(product,false);}
  });
  loadPromotions();
})();
