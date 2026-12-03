(()=>{'use strict';
const cfg=window.JIMPORT_CONFIG||{},db=window.supabase?.createClient?.(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY),$=id=>document.getElementById(id),money=n=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(Number(n||0)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let campaignScope='all',campaignIds=new Set(),weeklyIds=new Set(),weeklyOptions={};
let campaignName="Black Friday";
let products=[],combos=[],cart=[],compare=[],displayPriceMode="retail",blackFridayEnabled=false,blackFridayPercent=6;
const effectiveMode=p=>campaignName==='Ofertas de la Semana'&&applies(p)?(weeklyOptions[String(p?.id)]?.mode||displayPriceMode):displayPriceMode;
const effectivePercent=p=>campaignName==='Ofertas de la Semana'?0:blackFridayPercent;
const basePrice=p=>effectiveMode(p)==="wholesale"?Number(p?.wholesale_price??p?.price??0):effectiveMode(p)==="live"?((r,w)=>r>0&&w>0?Math.floor((r+w)/2):r||w||0)(Number(p?.price||0),Number(p?.wholesale_price??p?.price??0)):Number(p?.price||0);
const applies=p=>blackFridayEnabled&&(campaignName==='Ofertas de la Semana'?!!p?.__weeklyOffer&&weeklyIds.has(String(p?.id)):campaignScope!=='selected'||campaignIds.has(String(p?.id)));
const displayPrice = p => basePrice(p);
const retailPrice=p=>Number(p?.price||0),wholesalePrice=p=>Number(p?.wholesale_price??p?.price??0),bfPrice=p=>displayPrice(p),bfRegular=p=>campaignName==='Ofertas de la Semana'?basePrice(p):Math.ceil(bfPrice(p)*(1+blackFridayPercent/100)-1e-9),bfDiscount=()=>blackFridayPercent;
const bfProductDiscount=p=>applies(p)&&basePrice(p)>0?effectivePercent(p):0;
const bfComboDiscount=c=>blackFridayEnabled&&campaignName!=='Ofertas de la Semana'&&campaignScope==='all'&&Number(c.combo_price||0)>0?blackFridayPercent:0;
const bfComboRegular=c=>Math.ceil(Number(c.combo_price||0)*(1+blackFridayPercent/100)-1e-9);
const photo=p=>p?.image_url?'\n📷 '+p.image_url:'';
const wa=msg=>'https://wa.me/'+String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'')+'?text='+encodeURIComponent(msg);
function visible(p){return p.active!==false;}
async function start(){if(!db)return;const [a,b,c]=await Promise.all([db.from('products').select('*').limit(3000),db.from('jimport_super_combos').select('*').eq('active',true).order('created_at',{ascending:false}),db.from('jimport_store_settings').select('*').eq('id','main').maybeSingle()]);if(!c.error){displayPriceMode=c.data?.display_price_mode||'retail';campaignScope=c.data?.campaign_scope||'all';campaignIds=new Set((c.data?.campaign_product_ids||[]).map(String));weeklyIds=new Set((c.data?.weekly_product_ids||[]).map(String));weeklyOptions=c.data?.weekly_product_options||{};blackFridayEnabled=c.data?.black_friday_enabled===true&&(!c.data?.campaign_end_at||Date.parse(c.data.campaign_end_at)>Date.now());campaignName=String(c.data?.campaign_name||"Black Friday");blackFridayPercent=Number(c.data?.black_friday_percent??6);document.body.classList.toggle('black-friday-active',blackFridayEnabled);}if(!a.error)products=(a.data||[]).filter(visible);if(!b.error)combos=b.data||[];else $('jxCombos').textContent='Los Súper Combos estarán disponibles próximamente. Activa su tabla en Supabase.';drawCombos();drawCompare();enhanceCards();new MutationObserver(()=>enhanceCards()).observe($('productGrid'),{childList:true,subtree:false});}
async function refreshPriceSettings(){
 if(!db)throw new Error('Sin conexión');
 const {data,error}=await db.from('jimport_store_settings').select('*').eq('id','main').maybeSingle();
 if(error||!data)throw new Error(error?.message||'Configuración no disponible');
 displayPriceMode=['retail','wholesale','live'].includes(data.display_price_mode)?data.display_price_mode:'retail';
 campaignScope=data.campaign_scope||'all';campaignIds=new Set((data.campaign_product_ids||[]).map(String));weeklyIds=new Set((data.weekly_product_ids||[]).map(String));weeklyOptions=data.weekly_product_options||{};blackFridayEnabled=data.black_friday_enabled===true&&(!data.campaign_end_at||Date.parse(data.campaign_end_at)>Date.now());campaignName=String(data.campaign_name||"Black Friday");
 blackFridayPercent=Number(data.black_friday_percent??6);
}
const modeLabel=(p)=>campaignName==='Ofertas de la Semana'&&applies(p)?'PRECIO ESPECIAL':effectiveMode(p)==='wholesale'?'PRECIO POR MAYOR':effectiveMode(p)==='live'?'PRECIO LIVE':'PRECIO PÚBLICO';
function get(id){return products.find(p=>String(p?.id)===String(id));}
function cartAdd(id,qty=1,weekly=false){const p=get(id);if(!p||/agot|sin stock/i.test(p.stock||''))return false;const found=cart.find(x=>x.id===String(id)&&!!x.weekly===weekly);if(found)found.qty+=qty;else cart.push({id:String(id),qty,weekly});drawCart();return true;}
window.JIMPORT_CART_ADD=cartAdd;
function comboAdd(c){const ids=c.items||[];const label=c.name;cart.push({comboId:c.id,label,price:Number(c.combo_price),ids});drawCart();}
const cartProduct=x=>({...get(x.id),__weeklyOffer:!!x.weekly});
function drawCart(){const bar=$('jxCartBar');if(!bar)return;const total=cart.reduce((s,x)=>s+(x.comboId?x.price:displayPrice(cartProduct(x))*x.qty),0);bar.hidden=!cart.length;if(!cart.length)return;bar.innerHTML=`<div><b>🛒 Mi pedido · ${cart.reduce((n,x)=>n+(x.qty||1),0)} artículo(s)</b><span>Total estimado: ${money(total)}</span></div><button type="button" data-jx="view">Ver pedido</button><button type="button" data-jx="send">Enviar por WhatsApp</button>`;bar.querySelector('[data-jx="view"]').onclick=showCart;bar.querySelector('[data-jx="send"]').onclick=sendCart;}
function showCart(){let d=$('jxCartDialog');if(!d){d=document.createElement('dialog');d.id='jxCartDialog';d.className='jx-dialog jp-cart-drawer';document.body.append(d);d.addEventListener('click',e=>{if(e.target===d)d.close();});}d.innerHTML=`<div class="jp-cart-heading"><h2>Mi pedido</h2><button type="button" data-close-top aria-label="Cerrar carrito">×</button></div>${cart.length?'':'<p>Tu carrito está vacío. Explora el catálogo para agregar productos.</p>'}${cart.map((x,i)=>`<div class="jx-cart-line">${get(x.id)?.image_url?`<img class="jx-cart-photo" src="${esc(get(x.id).image_url)}" alt="">`:x.comboId&&get(x.ids?.[0])?.image_url?`<img class="jx-cart-photo" src="${esc(get(x.ids[0]).image_url)}" alt="">`:""}<span>${esc(x.comboId?'🔥 '+x.label:(get(x.id)?.name||'Producto')+' × '+x.qty)}</span><b>${money(x.comboId?x.price:displayPrice(cartProduct(x))*x.qty)}</b>${!x.comboId?`<button type="button" data-qty="${i}" data-delta="-1" aria-label="Reducir cantidad">−</button><button type="button" data-qty="${i}" data-delta="1" aria-label="Aumentar cantidad">+</button>`:""}<button type="button" data-remove="${i}" aria-label="Quitar">✕</button></div>`).join('')}<p><b>Total estimado: ${money(cart.reduce((n,x)=>n+(x.comboId?x.price:displayPrice(cartProduct(x))*x.qty),0))}</b></p><p>El precio final, stock y entrega se confirman por WhatsApp.</p><div class="jx-actions"><button class="button" data-send>Enviar pedido</button><button class="button button-outline" data-close>Cerrar</button></div>`;d.querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>{const x=cart[Number(b.dataset.qty)];x.qty=Math.max(1,x.qty+Number(b.dataset.delta));drawCart();showCart();});d.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.remove),1);drawCart();showCart();});d.querySelector('[data-send]').onclick=sendCart;d.querySelector('[data-close]').onclick=()=>d.close();d.querySelector('[data-close-top]').onclick=()=>d.close();d.querySelector('[data-send]').disabled=!cart.length;if(!d.open)d.showModal();}
async function sendCart(){if(!cart.length)return;window.JPTrack?.("cart_whatsapp","pedido");const tab=window.open('about:blank','_blank');try{await refreshPriceSettings();}catch(error){if(tab)tab.close();alert('No se pudo confirmar el precio vigente. No se enviará un precio incorrecto.');return;}drawCart();const lines=cart.map(x=>x.comboId?`• Súper Combo: ${x.label} — ${money(x.price)} (${x.ids.length} artículos)${(x.ids||[]).map(id=>photo(get(id))).join('')}`:`• ${get(x.id)?.name||'Producto'} (${modeLabel(cartProduct(x))}) × ${x.qty} — ${money(displayPrice(cartProduct(x))*x.qty)+photo(get(x.id))}`);const total=cart.reduce((s,x)=>s+(x.comboId?x.price:displayPrice(cartProduct(x))*x.qty),0);const link=wa('Hola JIMPORT, quisiera confirmar este pedido:\nPrecios por artículo: '+(blackFridayEnabled&&cart.some(x=>!x.comboId&&applies(cartProduct(x)))?' + '+campaignName.toUpperCase():'')+'\n'+lines.join('\n')+'\nTotal estimado: '+money(total)+'\n¿Me confirman disponibilidad, garantía y entrega?');if(tab)tab.location.replace(link);else window.location.href=link;}
function showComboInfo(c){
 const ps=(Array.isArray(c.items)?c.items:[]).map(get).filter(Boolean);
 let dlg=document.getElementById('jimportComboInfoDialog');
 if(!dlg){dlg=document.createElement('dialog');dlg.id='jimportComboInfoDialog';dlg.className='jimport-product-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});}
 dlg.dataset.currentComboId=String(c.id);
 const desc=c.description?`<p class="jimport-dialog-text">${esc(c.description)}</p>`:'';
 const list=ps.map(p=>`<li>${esc(p.name)}</li>`).join('');
 dlg.innerHTML=`<div class="jimport-dialog-head"><strong>Descripción del Súper Combo</strong><button type="button" class="jimport-dialog-close" aria-label="Cerrar descripción">✕</button></div><h3>${esc(c.name)}</h3>${desc}<p class="jimport-dialog-model">Productos incluidos:</p><ul class="jx-combo-dialog-items">${list}</ul>${blackFridayEnabled&&bfComboDiscount(c)>0?`<span class="bf-discount-badge">-${bfComboDiscount(c)}% ${esc(campaignName.toUpperCase())}</span><del class="bf-regular-price">${money(bfComboRegular(c))}</del><strong class="jimport-dialog-price">${money(c.combo_price)}</strong>`:`<strong class="jimport-dialog-price">${money(c.combo_price)}</strong>`}<a class="button" target="_blank" rel="noopener noreferrer" href="${wa('Hola JIMPORT, deseo información sobre el Súper Combo '+c.name+'\n💵 Precio del combo: '+money(c.combo_price)+'\n'+ps.map(p=>p.name+photo(p)).join('\n'))}">Consultar por WhatsApp ↗</a>`;
 dlg.querySelector('.jimport-dialog-close').onclick=()=>dlg.close();
 dlg.showModal();
}
function drawCombos(){
 const el=$('jxCombos');if(!el)return;
 if(!combos.length){el.innerHTML='<p class="jx-empty">Próximamente publicaremos nuestros Súper Combos.</p>';return;}
 el.innerHTML=combos.map(c=>{
  const ps=(Array.isArray(c.items)?c.items:[]).map(get).filter(Boolean);
  if(ps.length<2)return '';
  const details=[c.description?`<p>${esc(c.description)}</p>`:'',`<ul>${ps.map(p=>`<li>${esc(p.name)}</li>`).join('')}</ul>`].join('');
  const images=ps.slice(0,4).map(p=>p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:`<span class="jx-combo-placeholder" aria-label="Sin fotografía">📦</span>`).join('');
  const query='Hola JIMPORT, quiero consultar el Súper Combo '+c.name+' por '+money(c.combo_price)+'\n'+ps.map(p=>p.name+photo(p)).join('\n');
  return `<article class="jx-combo jx-combo-compact"><a class="jp-card-wa" target="_blank" rel="noopener noreferrer" aria-label="Consultar combo por WhatsApp" href="${esc(wa(query))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.7-.4-2.3.6.6-2.3-.4-.7A8 8 0 0 1 12 4zm-3 3c-.6 0-1.5 1-1.5 2.3 0 2.8 3.5 6.5 6.6 7.2 1.4.3 2.9-.6 3-1.6.1-.5-2.5-1.8-2.8-1.6l-1 1.1c-1.5-.6-3-2-3.5-3.5l.8-.9c.2-.3-.8-3-1.6-3z"/></svg></a><div class="jx-combo-images jx-combo-photo-grid">${images}</div><div class="jx-combo-content"><span class="jx-combo-tag">🔥 SÚPER COMBO</span><h3 title="${esc(c.name)}">${esc(c.name)}</h3><div class="jx-price">${blackFridayEnabled&&bfComboDiscount(c)>0?`<span class="bf-discount-badge">-${bfComboDiscount(c)}% ${esc(campaignName.toUpperCase())}</span><del class="bf-regular-price">${money(bfComboRegular(c))}</del><strong>${money(c.combo_price)}</strong>`:`<strong>${money(c.combo_price)}</strong>`}</div><button type="button" class="button jx-combo-add" data-combo="${esc(c.id)}">Añadir al carrito</button></div></article>`;
 }).join('');
 el.querySelectorAll('.jx-combo').forEach(card=>{
  card.style.cursor='pointer';
  const open=()=>{const c=combos.find(x=>String(x.id)===card.querySelector('[data-combo]')?.dataset.combo);if(c)showComboInfo(c);};
  card.addEventListener('click',e=>{if(e.target.closest('[data-combo],a'))return;open();});
  card.setAttribute('tabindex','0');card.setAttribute('role','button');
  card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-combo],a')){e.preventDefault();open();}});
 });
 el.querySelectorAll('[data-combo]').forEach(b=>b.onclick=()=>{const c=combos.find(x=>String(x.id)===b.dataset.combo);if(c)comboAdd(c);});
}

function enhanceCards(){document.querySelectorAll('#productGrid .product-card').forEach((card,i)=>{if(card.querySelector('.jx-card-actions'))return;const title=card.querySelector('h3')?.textContent?.trim(),p=products.find(x=>x.name===title);if(!p)return;const actions=document.createElement('div');actions.className='jx-card-actions';actions.innerHTML=`<button type="button" class="jx-add">+ Añadir al carrito</button><button type="button" class="jx-compare-add">Comparar</button>`;card.querySelector('.product-info')?.append(actions);actions.querySelector('.jx-add').onclick=()=>cartAdd(p.id);actions.querySelector('.jx-compare-add').onclick=()=>{const id=String(p?.id);compare=compare.includes(id)?compare.filter(x=>x!==id):[...compare.slice(-1),id];drawCompare();$('jxCompareSection').scrollIntoView({behavior:'smooth'});};});}
function clean(v){return String(v??'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
function localAnalysis(a,b){
 const av=displayPrice(a),bv=displayPrice(b),diff=Math.abs(av-bv);
 const txt=p=>[p.name,p.model,p.description,typeof p.specifications==='string'?p.specifications:JSON.stringify(p.specifications||{})].filter(Boolean).join(' ');
 const A=txt(a),B=txt(b),spec=(t,re)=>{const m=t.match(re);return m?Number(m[1]):null;};
 const watts=[spec(A,/(\d+(?:[.,]\d+)?)\s*W(?:atts?)?\b/i),spec(B,/(\d+(?:[.,]\d+)?)\s*W(?:atts?)?\b/i)];
 const parts=[];
 if(av>0&&bv>0){const cheap=av<=bv?a:b;parts.push('Precio: '+cheap.name+' es '+(av===bv?'igual de económico que la otra opción.':'la opción más económica por '+money(diff)+'.'));}
 if(watts.every(v=>v!==null)&&watts[0]!==watts[1]){const powerful=watts[0]>watts[1]?a:b;parts.push('Potencia anunciada: '+powerful.name+' indica '+Math.max(...watts)+' W frente a '+Math.min(...watts)+' W. Más potencia no garantiza compatibilidad con todos los dispositivos.');}
 else parts.push('No hay datos de potencia comparables suficientes para concluir cuál ofrece más rendimiento.');
 if(String(a.category||'').toLowerCase()!==String(b.category||'').toLowerCase())parts.push('Son categorías diferentes; revisa que ambos accesorios resuelvan la misma necesidad.');
 parts.push('Recomendación: prioriza compatibilidad con tu dispositivo, conectores y garantía. '+(av>0&&bv>0?'Si ambos cumplen los requisitos, '+(av<=bv?a.name:b.name)+' tiene el menor precio registrado.':'Confirma los datos faltantes con JIMPORT.'));
 return parts;
}
function drawCompare(){const el=$('jxCompare');if(!el)return;const selected=compare.map(get).filter(Boolean);
 el.innerHTML=selected.length?`<div class="jx-compare-grid">${selected.map(p=>`<article><img src="${esc(p.image_url||'')}" alt="${esc(p.name)}"><h3>${esc(p.name)}</h3><p>${esc(p.brand||'')} · ${esc(p.model||'')}</p><strong>${money(displayPrice(p))}</strong><p>${esc(clean(p.description||'Sin descripción'))}</p><p>${esc(clean(typeof p.specifications==='string'?p.specifications:JSON.stringify(p.specifications||'')))}</p></article>`).join('')}</div><div class="jx-compare-tools"><button type="button" class="button" id="jxCompareNow" ${selected.length!==2?'disabled':''}>✨ Compara ahora</button><button type="button" class="jx-quick" id="jxClearCompare">Limpiar comparación</button></div><div id="jxCompareResult" class="jx-compare-result" role="status" aria-live="polite">${selected.length<2?'Selecciona un segundo producto para obtener el análisis.':'Presiona «Compara ahora» para recibir una recomendación.'}</div>`:'<p>En el catálogo, elige «Comparar» en dos productos y pulsa «Compara ahora» para ver la recomendación aquí mismo.</p>';
 if($('jxClearCompare'))$('jxClearCompare').onclick=()=>{compare=[];drawCompare();};
 if($('jxCompareNow'))$('jxCompareNow').onclick=()=>{const [a,b]=selected;const result=$('jxCompareResult');result.replaceChildren();const title=document.createElement('h3');title.textContent='Análisis de compra JIMPORT';result.append(title);for(const line of localAnalysis(a,b)){const p=document.createElement('p');p.textContent=line;result.append(p);}const note=document.createElement('small');note.textContent='Comparación automática basada en los datos registrados en el catálogo. No utiliza un modelo de IA generativa ni verifica especificaciones externas.';result.append(note);};
}

// Comparte el modo vigente con carrito, comparador y cuadros abiertos.
window.addEventListener('jimport:prices-changed',event=>{
 const s=event.detail||{};
 displayPriceMode=['retail','wholesale','live'].includes(s.display_price_mode)?s.display_price_mode:'retail';
 campaignScope=s.campaign_scope||'all';campaignIds=new Set((s.campaign_product_ids||[]).map(String));weeklyIds=new Set((s.weekly_product_ids||[]).map(String));weeklyOptions=s.weekly_product_options||{};blackFridayEnabled=s.black_friday_enabled===true;campaignName=String(s.campaign_name||"Black Friday");
 blackFridayPercent=Number(s.black_friday_percent??6);
 drawCart();
 drawCompare();
 drawCombos();
 const cartDialog=$('jxCartDialog');
 if(cartDialog?.open)showCart();
 const comboDialog=$('jimportComboInfoDialog');
 if(comboDialog?.open){
  const selected=combos.find(x=>String(x.id)===comboDialog.dataset.currentComboId);
  if(selected){comboDialog.close();showComboInfo(selected);}
 }
});
document.querySelectorAll("[data-open-cart]").forEach(b=>b.onclick=showCart);
start();
})();
