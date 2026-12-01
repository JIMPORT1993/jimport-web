/* JIMPORT: navegación por áreas; conserva los nodos y formularios originales. */
document.addEventListener('DOMContentLoaded',()=>{
 const d=document.getElementById('dashboard');if(!d)return;
 const q=s=>d.querySelector(s), original=[...d.children];
 const areas=[['catalogo','Catálogo e inventario','Productos, existencias y organización','▦'],['campanas','Precios y campañas','Black Friday, Cyber Monday y ofertas','✦'],['ventas','Ventas y reportes','Compras verificadas y ganancias','▤'],['clientes','Clientes y visitas','Opiniones y estadísticas','◎'],['herramientas','Otras herramientas','Nuevas funciones del administrador','⚙']];
 const shell=document.createElement('div');shell.className='ja-shell';shell.innerHTML='<aside class="ja-sidebar"><div class="ja-brand">JIMPORT <small>CONTROL CENTER</small></div><nav aria-label="Áreas del administrador"></nav><button type="button" class="ja-logout">Cerrar sesión</button></aside><div class="ja-workspace"><header class="ja-heading"><div><small>ESPACIO DE TRABAJO</small><h2></h2><p></p></div><a href="index.html" class="ja-store">Ver tienda ↗</a></header><div class="ja-actions"><button type="button" data-short="newProduct">＋ Nuevo producto</button><button type="button" data-short="weeklyOffersAdmin">✦ Ofertas semanales</button><button type="button" data-short="verifiedSaleForm">＋ Registrar venta</button></div><div class="ja-areas"></div></div>';
 const panels=new Map(), nav=shell.querySelector('nav');
 for(const [id,title,desc,icon] of areas){const b=document.createElement('button');b.type='button';b.dataset.area=id;b.innerHTML=`<span aria-hidden="true">${icon}</span>${title}`;nav.append(b);const p=document.createElement('div');p.className='ja-area';p.dataset.area=id;shell.querySelector('.ja-areas').append(p);panels.set(id,p);}
 const claimed=new Set();const range=(a,b)=>{if(!a||!b)return [];const i=original.indexOf(a),j=original.indexOf(b);return i>=0&&j>=i?original.slice(i,j+1):[];};
 function add(area,title,desc,nodes){nodes=nodes.filter(n=>n&&!claimed.has(n));if(!nodes.length)return;const dt=document.createElement('details');dt.className='ja-section';const s=document.createElement('summary');const t=document.createElement('strong');t.textContent=title;const sub=document.createElement('small');sub.textContent=desc;s.append(t,sub);const body=document.createElement('div');body.className='ja-section-body';for(const n of nodes){claimed.add(n);body.append(n);}dt.append(s,body);panels.get(area).append(dt);return dt;}
 add('catalogo','Productos y existencias','Buscar, editar, importar y controlar stock',[q('#inventorySummary'),q('#inventoryAlerts'),...range(q('#newProduct')?.closest('.admin-toolbar'),q('#productForm')),...range(q('#importStatus'),q('#adminProducts'))]);
 add('catalogo','Marcas y categorías','Organiza el catálogo',range(q('#brandsPanel'),q('#managedCategories')));
 add('catalogo','Productos duplicados','Revisa registros repetidos',[q('[aria-labelledby="duplicateTitle"]')]);
 add('campanas','Configuración de precios y campañas','Modalidad de precios, Black Friday y Cyber Monday',[q('#storePriceSettings')]);
 add('campanas','Ofertas de la semana','Selecciona productos y personaliza precios',[q('#weeklyOffersAdmin')]);
 add('campanas','Súper Combos','Crea y administra paquetes',[q('#jxComboAdmin')]);
 add('campanas','Promociones de portada','Gestiona promociones independientes',range(q('#newPromotion')?.closest('.admin-toolbar'),q('#adminPromotions')));
 add('ventas','Compras verificadas','Registra ventas y descuenta inventario',[q('[aria-labelledby="salesTitle"]')]);
 add('ventas','Reporte de ventas y ganancias','Consulta ingresos y utilidad',[q('#dailySalesReport')]);
 add('clientes','Opiniones de clientes','Aprueba y administra reseñas',[q('[aria-labelledby="reviewsAdminTitle"]')]);
 add('clientes','Estadísticas de visitas','Consulta tráfico y origen de visitas',[q('.visits-panel')]);
 function extra(n){if(n.nodeType!==1||claimed.has(n)||n===shell)return;const title=n.querySelector('h2,h3')?.textContent.trim()||n.getAttribute('aria-label')||'Herramienta adicional';add('herramientas',title,'Administrar esta función',[n]);nav.querySelector('[data-area="herramientas"]').hidden=false;}
 original.forEach(extra);d.prepend(shell);
 const extraBtn=nav.querySelector('[data-area="herramientas"]');extraBtn.hidden=!panels.get('herramientas').children.length;
 function select(id){const info=areas.find(a=>a[0]===id);if(!info)return;for(const [key,p] of panels)p.hidden=key!==id;nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===id)));shell.querySelector('.ja-heading h2').textContent=info[1];shell.querySelector('.ja-heading p').textContent=info[2];}
 function reveal(id,click=false){const n=document.getElementById(id),p=n?.closest('.ja-area');if(!p)return;select(p.dataset.area);const section=n.closest('.ja-section');if(section)section.open=true;if(click)n.click();requestAnimationFrame(()=>n.scrollIntoView({block:'nearest',behavior:'smooth'}));}
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-area]');if(b)select(b.dataset.area);});
 shell.querySelectorAll('[data-short]').forEach(b=>b.addEventListener('click',()=>reveal(b.dataset.short,b.dataset.short==='newProduct')));
 shell.querySelector('.ja-logout').onclick=()=>document.getElementById('logout')?.click();
 document.querySelectorAll('.admin-quicknav a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();reveal(a.hash.slice(1));}));
 new MutationObserver(rs=>rs.forEach(r=>r.addedNodes.forEach(extra))).observe(d,{childList:true});
 select('catalogo');panels.get('catalogo').querySelector('details').open=true;
 if(location.hash)reveal(location.hash.slice(1));window.addEventListener('hashchange',()=>reveal(location.hash.slice(1)));
});
