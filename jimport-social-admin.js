(() => {
  'use strict';
  const dash=document.getElementById('dashboard');
  if(!dash||document.getElementById('jimportSocial')) return;
  const cfg=window.JIMPORT_CONFIG||{};
  if(!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)return;
  const client=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  const section=document.createElement('section');
  section.id='jimportSocial';section.className='panel';
  section.innerHTML=`<style>
  #jimportSocial{border:1px solid #b7c9de!important;overflow:hidden;color:#14263a!important;background:#fff!important}
  #jimportSocial .js-head{padding:20px;border-radius:14px;background:linear-gradient(125deg,#101c35,#30304f);color:white!important;margin-bottom:14px}
  #jimportSocial .js-head h2,#jimportSocial .js-head p{color:white!important;margin:6px 0}
  #jimportSocial .js-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:20px;align-items:start}
  #jimportSocial label{display:block;margin:8px 0;color:#24364b!important}
  #jimportSocial select,#jimportSocial input,#jimportSocial textarea{width:100%;box-sizing:border-box;padding:9px;border:1px solid #b7c9de;border-radius:8px;color:#17263a!important;background:white!important}
  #jimportSocial canvas{display:block;width:100%;max-width:390px;height:auto;margin:auto;border-radius:14px;background:#0e1930}
  #jimportSocial .js-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
  #jimportSocial .js-actions button{cursor:pointer;padding:10px 13px;background:#075985!important;color:white!important;border:0;border-radius:8px;font-weight:700}
  #jimportSocial .js-actions button:disabled{opacity:.45;cursor:not-allowed}
  #jimportSocial .js-row{padding:10px 0;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
  #jimportSocial .js-row small{color:#475569!important;display:block}
  @media(max-width:720px){#jimportSocial .js-layout{grid-template-columns:1fr}}
  </style>
  <div class="js-head"><div style="font-size:12px;letter-spacing:2px;color:#87e5ff">JIMPORT · MARKETING ORGÁNICO</div><h2>Social Catalog Premium</h2><p>Genera diseños con tu catálogo real y administra publicaciones de Facebook e Instagram.</p></div>
  <div class="js-actions"><button type="button" data-refresh>Actualizar catálogo y cola</button><a href="https://business.facebook.com/" target="_blank" rel="noopener noreferrer">Abrir Meta Business Suite ↗</a></div>
  <p data-status role="status">Pulsa actualizar para cargar los productos.</p>
  <div class="js-layout">
  <div><label>Buscar producto<input data-search placeholder="Nombre o marca"></label><label>Producto<select data-product></select></label>
  <label>Formato<select data-format><option value="1350">Publicación vertical 1080 × 1350</option><option value="1080">Cuadrado 1080 × 1080</option><option value="1920">Historia 1080 × 1920</option></select></label>
  <label>Mostrar precio<select data-price><option value="yes">Sí · precio al publicar</option><option value="no">No · consulta en web</option></select></label>
  <label>Texto para redes<textarea data-caption rows="7"></textarea></label>
  <div class="js-actions"><button type="button" data-copy>Copiar texto</button><button type="button" data-download disabled>Descargar JPG</button><button type="button" data-queue>Añadir a cola automática</button></div>
  <small>Las publicaciones existentes no cambian de imagen automáticamente. El enlace del producto y la web muestran sus datos actuales. La cola automática requiere permisos de Meta y la configuración del flujo de GitHub.</small></div>
  <div><canvas width="1080" height="1350" data-canvas aria-label="Vista previa del diseño"></canvas><p data-image-status aria-live="polite"></p></div></div>
  <h3>Seguimiento de publicaciones</h3><p>Los nuevos productos se añaden a la cola al guardarse después de instalar el SQL. Solo salen productos visibles, en stock y con imagen.</p><div data-history></div>`;
  dash.prepend(section);
  const nav=document.querySelector('.admin-quicknav');
  if(nav){const a=document.createElement('a');a.href='#jimportSocial';a.textContent='✦ Redes sociales';nav.append(a);}
  const $=n=>section.querySelector('[data-'+n+']');
  let rows=[], selected=null, ready=false, renderId=0, loading=false, queueRows=[];
  const label={pending:'Pendiente',publishing:'Verificar publicación',published:'Publicado',review:'Revisar',skipped:'Omitido'};
  // CSV compatible with quoted commas, embedded line breaks and escaped quotes.
  function parseCSV(text){const all=[];let row=[],s='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){s+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(Boolean))all.push(row);row=[];s='';}else s+=c;}if(s||row.length){row.push(s);all.push(row);}const h=all.shift()||[];if(h[0])h[0]=h[0].replace(/^\uFEFF/,'');return all.map(r=>Object.fromEntries(h.map((key,i)=>[key,r[i]||''])));}
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  async function admin(){const {data,error}=await client.rpc('jimport_is_admin');if(error||!data)throw Error('Inicia sesión como administrador.');}
  async function refresh(){
    if(loading||dash.hidden)return;loading=true;$('status').textContent='Leyendo catálogo actual…';
    try{
      await admin();const r=await fetch('/api/meta-catalog.csv',{cache:'no-store'});if(!r.ok)throw Error('Catálogo Meta no disponible.');
      rows=parseCSV(await r.text()).filter(p=>p.id&&p.title&&p.image_link);
      if(!rows.length)throw Error('Catálogo vacío.');
      populate();$('status').textContent=rows.length+' productos visibles · datos del catálogo actual.';
      await history();
    }catch(e){$('status').textContent=e.message;}
    finally{loading=false;}
  }
  function populate(){
    const prev=$('product').value, term=norm($('search').value);
    const list=rows.filter(p=>norm(p.title+' '+p.brand+' '+p.product_type).includes(term));
    $('product').replaceChildren(...list.map(p=>new Option(p.title+' · '+p.price,p.id)));
    if(list.some(p=>p.id===prev))$('product').value=prev;
    choose();
  }
  function choose(){
    selected=rows.find(p=>p.id===$('product').value)||null;
    $('queue').disabled=!selected;
    if(!selected){renderId++;ready=false;$('download').disabled=true;$('caption').value='';$('image-status').textContent='No hay coincidencias.';const c=$('canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);return;}
    const p=selected, desc=p.description.slice(0,280), price=$('price').value==='yes'?'\nPrecio al publicar: '+p.price+'.':'';
    $('caption').value='⚡ '+p.title+'\n'+desc+price+'\nConsulta precio y disponibilidad actual en '+p.link+'\n#JIMPORT #TecnologíaPremium #Ecuador';
    render(p);
  }
  function img(url){return new Promise((resolve,reject)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>resolve(i);i.onerror=()=>reject(Error('No se pudo leer la imagen para descargar. Prueba otra fotografía o revisa el origen.'));i.src=url;});}
  function rounded(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
  function fit(ctx,text,max,size,min=24){while(size>min){ctx.font='bold '+size+'px Arial';if(ctx.measureText(text).width<=max)break;size-=2;}ctx.font='bold '+size+'px Arial';}
  function lines(ctx,text,max){let result=[],line='';for(const word of text.split(/\s+/)){let t=(line+' '+word).trim();if(ctx.measureText(t).width>max&&line){result.push(line);line=word;}else line=t;}if(line)result.push(line);return result;}
  async function render(p){
    const seq=++renderId;ready=false;$('download').disabled=true;$('image-status').textContent='Generando vista previa…';
    const c=$('canvas'),h=Number($('format').value),w=1080;c.width=w;c.height=h;const ctx=c.getContext('2d');
    const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#0b1224');gradient.addColorStop(1,'#222d51');ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    const margin=75,top=h===1920?220:65, photoY=top+148, photoH=h===1080?450:h===1920?950:645, titleY=photoY+photoH+72;
    ctx.fillStyle='#6de2ff';ctx.fillRect(margin,top,105,8);ctx.fillStyle='white';ctx.font='bold 48px Arial';ctx.fillText('JIMPORT',margin,top+63);ctx.fillStyle='#a7c9e8';ctx.font='bold 23px Arial';ctx.fillText('TECNOLOGÍA PREMIUM',margin,top+100);
    rounded(ctx,margin,photoY,930,photoH,34,'#fff');
    try{
      const [pic,logo]=await Promise.all([img(p.image_link),img('assets/logo-jimport.png').catch(()=>null)]);
      if(seq!==renderId)return;
      function contained(i,x,y,w,h){const scale=Math.min(w/i.width,h/i.height),iw=i.width*scale,ih=i.height*scale;ctx.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);}
      contained(pic,margin+40,photoY+34,850,photoH-68);
      if(logo)contained(logo,850,top+15,140,95);
      ctx.fillStyle='#6de2ff';fit(ctx,p.brand.toUpperCase(),930,29);ctx.fillText(p.brand.toUpperCase(),margin,titleY-25,930);
      ctx.fillStyle='white';let size=46,l;do{ctx.font='bold '+size+'px Arial';l=lines(ctx,p.title,930);if(l.length<=3)break;size-=2;}while(size>=26);
      l.slice(0,3).forEach((line,i)=>ctx.fillText(line+(i===2&&l.length>3?'…':''),margin,titleY+size*i,930));
      const priceY=h===1080?935:h-215;
      ctx.fillStyle='white';const price=$('price').value==='yes'?'$'+p.price.replace(' USD',''):'Consulta en la web';fit(ctx,price,640,h===1080?50:67);ctx.fillText(price,margin,priceY,640);
      rounded(ctx,728,priceY-51,277,62,15,'#6de2ff');ctx.fillStyle='#0e1930';ctx.font='bold 25px Arial';ctx.fillText('VER CATÁLOGO',746,priceY-12);
      ctx.fillStyle='#a7c9e8';ctx.font='23px Arial';ctx.fillText('Consulta precio y disponibilidad actual',margin,priceY+44,930);
      ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('jimport-web.vercel.app',540,h-45);ctx.textAlign='start';
      ready=true;$('download').disabled=false;$('image-status').textContent='Diseño listo para descargar.';
    }catch(e){if(seq===renderId)$('image-status').textContent=e.message;}
  }
  async function history(){
    const {data,error}=await client.from('jimport_social_queue').select('*').order('queued_at',{ascending:false}).limit(60);
    $('history').replaceChildren();
    if(error){$('history').textContent='Instala JIMPORT_SOCIAL.sql para habilitar la cola. '+error.message;return;}
    queueRows=data||[];
    if(!queueRows.length){$('history').textContent='Sin productos en cola. Puedes añadir uno existente para probar.';return;}
    for(const row of queueRows){
      const el=document.createElement('div');el.className='js-row';const info=document.createElement('div');const title=document.createElement('strong');title.textContent=rows.find(p=>p.id===row.product_id)?.title||row.product_id;
      const status=document.createElement('small');status.textContent='Facebook: '+label[row.facebook_status]+' · Instagram: '+label[row.instagram_status];info.append(title,status);if(row.last_error){const err=document.createElement('small');err.textContent=row.last_error;info.append(err);}el.append(info);
      for(const channel of ['facebook','instagram']){if(!['review','publishing'].includes(row[channel+'_status']))continue;const b=document.createElement('button');b.type='button';b.textContent='Reintentar '+channel;b.onclick=async()=>{if(!confirm('Verifica en '+channel+' que la publicación NO existe y que no hay un proceso activo. ¿Confirmas?'))return;const {error}=await client.rpc('jimport_social_retry',{p_id:row.product_id,p_channel:channel});if(error)$('status').textContent=error.message;else history();};el.append(b);}
      $('history').append(el);
    }
  }
  $('refresh').onclick=refresh;$('search').oninput=populate;$('product').onchange=choose;$('format').onchange=choose;$('price').onchange=choose;
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('caption').value);$('status').textContent='Texto copiado.';}catch{$('caption').select();$('status').textContent='Selecciona y copia el texto.';}};
  $('download').onclick=()=>{if(!ready||!selected)return;const name=selected.id;$('canvas').toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='JIMPORT-'+name+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/jpeg',.93);};
  $('queue').onclick=async()=>{if(!selected)return;try{await admin();const {error}=await client.rpc('jimport_social_enqueue',{p_id:selected.id});if(error)throw error;$('status').textContent='Producto registrado en la cola (no se duplica).';await history();}catch(e){$('status').textContent=e.message;}};
  let opened=false;new MutationObserver(()=>{if(!dash.hidden&&!opened){opened=true;refresh();}if(dash.hidden)opened=false;}).observe(dash,{attributes:true,attributeFilter:['hidden']});
  if(!dash.hidden){opened=true;refresh();}
  setInterval(()=>{if(!dash.hidden&&document.visibilityState==='visible'&&!section.contains(document.activeElement))refresh();},300000);
})();
