(()=>{'use strict';
const cfg=window.JIMPORT_CONFIG||{},db=window.supabase?.createClient?.(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY),$=id=>document.getElementById(id),money=n=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n||0)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let campaignDiscountMode="special";
let products=[],combos=[],cart=[],compare=[],displayPriceMode="retail",blackFridayEnabled=false,blackFridayPercent=6,blackFridayCampaign="black_friday";
const campaignLabel=()=>JCampaign.label(blackFridayCampaign);
const basePrice=p=>displayPriceMode==="wholesale"?Number(p?.wholesale_price??p?.price??0):displayPriceMode==="live"?Math.floor((Number(p?.price||0)+Number(p?.wholesale_price??p?.price??0))/2):Number(p?.price||0);
const displayPrice=p=>blackFridayEnabled&&campaignDiscountMode==="global"?JCampaign.sale(basePrice(p),blackFridayPercent):basePrice(p);
const retailPrice=p=>Number(p?.price||0),wholesalePrice=p=>Number(p?.wholesale_price??p?.price??0),bfPrice=p=>displayPrice(p),bfRegular=p=>{const ref=Math.round(basePrice(p)/(1-Math.max(0,Math.min(90,blackFridayPercent))/100));return [p.old_price,p.price].some(v=>v!=null&&Math.round(Number(v)*100)===Math.round(ref*100))?ref:basePrice(p)},bfDiscount=p=>bfRegular(p)>basePrice(p)?Math.floor((1-basePrice(p)/bfRegular(p))*100+1e-9):0;
const bfProductDiscount=p=>blackFridayEnabled&&bfPrice(p)>0?bfDiscount(p):0;
const bfComboDiscount=c=>0;
const bfComboRegular=c=>Math.round(Number(c.combo_price||0)/(1-Math.max(0,Math.min(90,blackFridayPercent))/100));
const photo=p=>p?.image_url?'\n📷 '+p.image_url:'';
const wa=msg=>'https://wa.me/'+String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'')+'?text='+encodeURIComponent(msg);
function comboWhatsappHref(c, ps=[]){return wa('Hola JIMPORT, quiero consultar el Súper Combo '+c.name+'\n💵 Precio del combo: '+money(c.combo_price)+'\n'+ps.map(p=>p.name+photo(p)).join('\n'));}
function visible(p){return p.active!==false;}
async function start(){if(!db)return;const [a,b,c]=await Promise.all([db.from('products').select('*').limit(3000),db.from('jimport_super_combos').select('*').eq('active',true).order('created_at',{ascending:false}),db.from('jimport_store_settings').select('*').eq('id','main').maybeSingle()]);if(!c.error){campaignDiscountMode=c.data?.campaign_discount_mode;displayPriceMode=JCampaign.mode(c.data);blackFridayEnabled=JCampaign.active(c.data);blackFridayPercent=Math.max(0,Math.min(90,Number(c.data?.black_friday_percent??6)));blackFridayCampaign=c.data?.black_friday_campaign||"black_friday";document.body.classList.toggle('black-friday-active',blackFridayEnabled);}if(!a.error)products=(a.data||[]).filter(visible);if(!b.error)combos=b.data||[];else $('jxCombos').textContent='Los Súper Combos estarán disponibles próximamente. Activa su tabla en Supabase.';drawCombos();drawCompare();enhanceCards();new MutationObserver(()=>enhanceCards()).observe($('productGrid'),{childList:true,subtree:false});}
async function refreshPriceSettings(){
 if(!db)throw new Error('Sin conexión');
 const {data,error}=await db.from('jimport_store_settings').select('*').eq('id','main').maybeSingle();
 if(error||!data)throw new Error(error?.message||'Configuración no disponible');
 campaignDiscountMode=data.campaign_discount_mode;displayPriceMode=JCampaign.mode(data);
 blackFridayEnabled=JCampaign.active(data);
 blackFridayPercent=Math.max(0,Math.min(90,Number(data.black_friday_percent??6)));blackFridayCampaign=data.black_friday_campaign||"black_friday";
}
const modeLabel=()=>displayPriceMode==='wholesale'?'PRECIO POR MAYOR':displayPriceMode==='live'?'PRECIO LIVE':'PRECIO PÚBLICO';
function get(id){return products.find(p=>String(p.id)===String(id));}
function cartAdd(id,qty=1){const p=get(id);if(!p||p.stock==='Agotado')return;const found=cart.find(x=>x.id===String(id));if(found)found.qty+=qty;else cart.push({id:String(id),qty});drawCart();}
window.JIMPORT_CART_ADD=cartAdd;
function comboAdd(c){const ids=c.items||[];const label=c.name;cart.push({comboId:c.id,label,price:Number(c.combo_price),ids});drawCart();}
function drawCart(){const bar=$('jxCartBar');if(!bar)return;const total=cart.reduce((s,x)=>s+(x.comboId?x.price:displayPrice(get(x.id))*x.qty),0);bar.hidden=!cart.length;if(!cart.length)return;bar.innerHTML=`<div><b>🛒 Mi pedido · ${cart.length} selección(es)</b><span>Total estimado: ${money(total)}</span></div><button type="button" data-jx="view">Ver pedido</button><button type="button" data-jx="send">Enviar por WhatsApp</button>`;bar.querySelector('[data-jx="view"]').onclick=showCart;bar.querySelector('[data-jx="send"]').onclick=sendCart;}
function showCart(){let d=$('jxCartDialog');if(!d){d=document.createElement('dialog');d.id='jxCartDialog';d.className='jx-dialog';document.body.append(d);}d.innerHTML=`<h2>Tu pedido</h2>${cart.map((x,i)=>`<div class="jx-cart-line"><span>${esc(x.comboId?'🔥 '+x.label:(get(x.id)?.name||'Producto')+' × '+x.qty)}</span><b>${money(x.comboId?x.price:displayPrice(get(x.id))*x.qty)}</b><button type="button" data-remove="${i}" aria-label="Quitar">✕</button></div>`).join('')}<p>El precio final, stock y entrega se confirman por WhatsApp.</p><div class="jx-actions"><button class="button" data-send>Enviar pedido</button><button class="button button-outline" data-close>Cerrar</button></div>`;d.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.remove),1);drawCart();showCart();});d.querySelector('[data-send]').onclick=sendCart;d.querySelector('[data-close]').onclick=()=>d.close();if(!d.open)d.showModal();}
async function sendCart(){if(!cart.length)return;const tab=window.open('about:blank','_blank');try{await refreshPriceSettings();}catch(error){if(tab)tab.close();alert('No se pudo confirmar el precio vigente. No se enviará un precio incorrecto.');return;}drawCart();const lines=cart.map(x=>x.comboId?`• Súper Combo: ${x.label} — ${money(x.price)} (${x.ids.length} artículos)`:`• ${get(x.id)?.name||'Producto'} × ${x.qty} — ${money(displayPrice(get(x.id))*x.qty)+photo(get(x.id))}`);const total=cart.reduce((s,x)=>s+(x.comboId?x.price:displayPrice(get(x.id))*x.qty),0);const link=wa('Hola JIMPORT, quisiera confirmar este pedido:\nModalidad vigente: '+modeLabel()+(blackFridayEnabled?' + '+campaignLabel():'')+'\n'+lines.join('\n')+'\nTotal estimado: '+money(total)+'\n¿Me confirman disponibilidad, garantía y entrega?');if(tab)tab.location.replace(link);else window.location.href=link;}
function showComboInfo(c){
 const ps=(Array.isArray(c.items)?c.items:[]).map(get).filter(Boolean);
 let dlg=document.getElementById('jimportComboInfoDialog');
 if(!dlg){dlg=document.createElement('dialog');dlg.id='jimportComboInfoDialog';dlg.className='jimport-product-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});}
 dlg.dataset.currentComboId=String(c.id);
 const desc=c.description?`<p class="jimport-dialog-text">${esc(c.description)}</p>`:'';
 const list=ps.map(p=>`<li>${esc(p.name)}</li>`).join('');
 dlg.innerHTML=`<div class="jimport-dialog-head"><strong>Descripción del Súper Combo</strong><button type="button" class="jimport-dialog-close" aria-label="Cerrar descripción">✕</button></div><h3>${esc(c.name)}</h3>${desc}<p class="jimport-dialog-model">Productos incluidos:</p><ul class="jx-combo-dialog-items">${list}</ul>${blackFridayEnabled&&bfComboDiscount(c)>0?`<span class="bf-discount-badge">-${bfComboDiscount(c)}% ${campaignLabel()}</span><del class="bf-regular-price">${money(bfComboRegular(c))}</del><strong class="jimport-dialog-price">${money(c.combo_price)}</strong>`:`<strong class="jimport-dialog-price">${money(c.combo_price)}</strong>`}<a class="button" target="_blank" rel="noopener noreferrer" href="${wa('Hola JIMPORT, deseo información sobre el Súper Combo '+c.name+'\n💵 Precio del combo: '+money(c.combo_price))}">Consultar por WhatsApp ↗</a>`;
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
  return `<article class="jx-combo jx-combo-compact"><div class="jx-combo-images jx-combo-photo-grid">${images}<a class="jx-combo-wa-fab" data-combo-wa="${esc(c.id)}" href="${comboWhatsappHref(c, ps)}" target="_blank" rel="noopener noreferrer" aria-label="Consultar ${esc(c.name)} por WhatsApp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.8 12.8 0 1 0 16 3Zm0 23.2a10.4 10.4 0 0 1-5.3-1.4l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.2Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.5 8.5 0 0 1-2.5-1.5 9.2 9.2 0 0 1-1.7-2.1c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4 2.4 3.7 5.9 5.1c.8.3 1.4.5 1.9.6.8.3 1.5.2 2.1.1.7-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.3-.6-.4Z"/></svg></a></div><div class="jx-combo-content"><span class="jx-combo-tag">🔥 SÚPER COMBO</span><h3 title="${esc(c.name)}">${esc(c.name)}</h3><div class="jx-price">${blackFridayEnabled&&bfComboDiscount(c)>0?`<span class="bf-discount-badge">-${bfComboDiscount(c)}% ${campaignLabel()}</span><del class="bf-regular-price">${money(bfComboRegular(c))}</del><strong>${money(c.combo_price)}</strong>`:`<strong>${money(c.combo_price)}</strong>`}</div><div class="jx-combo-actions"><button type="button" class="button jx-combo-add" data-combo="${esc(c.id)}">Añadir al pedido</button></div></div></article>`;
 }).join('');
 el.querySelectorAll('.jx-combo').forEach(card=>{
  card.style.cursor='pointer';
  const open=()=>{const c=combos.find(x=>String(x.id)===card.querySelector('[data-combo]')?.dataset.combo);if(c)showComboInfo(c);};
  card.addEventListener('click',e=>{if(e.target.closest('[data-combo], [data-combo-wa]'))return;open();});
  card.setAttribute('tabindex','0');card.setAttribute('role','button');
  card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('[data-combo], [data-combo-wa]')){e.preventDefault();open();}});
 });
 el.querySelectorAll('[data-combo]').forEach(b=>b.onclick=()=>{const c=combos.find(x=>String(x.id)===b.dataset.combo);if(c)comboAdd(c);});
}

function enhanceCards(){document.querySelectorAll('#productGrid .product-card').forEach((card,i)=>{if(card.querySelector('.jx-card-actions'))return;const title=card.querySelector('h3')?.textContent?.trim(),p=products.find(x=>x.name===title);if(!p)return;const actions=document.createElement('div');actions.className='jx-card-actions';actions.innerHTML=`<a class="jx-wa-link" target="_blank" rel="noopener noreferrer">WhatsApp</a><button type="button" class="jx-add">+ Añadir al pedido</button><button type="button" class="jx-compare-add">Comparar</button>`;card.querySelector('.product-info')?.append(actions);actions.querySelector('.jx-wa-link').href=wa('Hola JIMPORT, deseo información sobre '+p.name+'\nModalidad vigente: '+modeLabel()+(blackFridayEnabled?' + '+campaignLabel():'')+'\nPrecio del producto: '+money(displayPrice(p))+photo(p));actions.querySelector('.jx-add').onclick=()=>cartAdd(p.id);actions.querySelector('.jx-compare-add').onclick=()=>{const id=String(p.id);compare=compare.includes(id)?compare.filter(x=>x!==id):[...compare.slice(-1),id];drawCompare();$('jxCompareSection').scrollIntoView({behavior:'smooth'});};});}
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
 const s=event.detail||{};campaignDiscountMode=s.campaign_discount_mode;
 displayPriceMode=['retail','wholesale','live'].includes(s.display_price_mode)?s.display_price_mode:'retail';
 blackFridayEnabled=s.black_friday_enabled===true;
 blackFridayPercent=Number(s.black_friday_percent??6);blackFridayCampaign=s.black_friday_campaign||"black_friday";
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
start();
})();
