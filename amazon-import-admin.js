(() => {
  const $=id=>document.getElementById(id);
  const url=$('jpAmazonUrl'),run=$('jpAmazonGenerate'),status=$('jpAmazonStatus'),preview=$('jpAmazonPreview'),actions=$('jpAmazonActions');
  if(!run||!window.JIMPORT_CONFIG||!window.supabase)return;
  const cfg=window.JIMPORT_CONFIG;
  const authClient=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  let current=null;
  const text=(tag,value,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=value||'';return e;};
  function makePreview(data){
    preview.replaceChildren();const src=data.source||{},g=data.generated||{};
    const main=g.name||src.name||'Producto importado';
    preview.append(text('h4',main));
    if(src.images?.length){const img=document.createElement('img');img.src=src.images[0];img.alt='Imagen de referencia del producto';img.loading='lazy';img.referrerPolicy='no-referrer';preview.append(img);}
    const meta=[['Marca',g.brand||src.brand],['Modelo / SKU',g.model||src.model]];
    const grid=document.createElement('div');grid.className='jp-amazon-meta';
    meta.forEach(([k,v])=>{if(v){const item=document.createElement('div');item.append(text('small',k),text('b',v));grid.append(item);}});
    preview.append(grid);
    preview.append(text('h5','Descripción propuesta'));
    preview.append(text('p',g.description||src.description||'No se recuperó una descripción.'));
    const lists=[['Características',g.features],['Compatibilidad',g.compatibility]];
    lists.forEach(([title,items])=>{if(Array.isArray(items)&&items.length){preview.append(text('h5',title));const ul=document.createElement('ul');items.forEach(x=>ul.append(text('li',x)));preview.append(ul);}});
    if(Array.isArray(g.specifications)&&g.specifications.length){preview.append(text('h5','Especificaciones'));const table=document.createElement('div');table.className='jp-amazon-specs';g.specifications.forEach(x=>{const row=document.createElement('div');row.append(text('b',x.label||''),text('span',x.value||''));table.append(row);});preview.append(table);}
    (data.notes||[]).forEach(n=>preview.append(text('p',n,'jp-amazon-note')));
    const gallery=document.createElement('div');gallery.className='jp-amazon-thumbs';
    (src.images||[]).slice(0,8).forEach((u,i)=>{const label=document.createElement('label');const cb=document.createElement('input');cb.type='checkbox';cb.checked=i===0;cb.value=u;cb.className='jp-amazon-image-choice';const img=document.createElement('img');img.src=u;img.alt='Imagen '+(i+1);img.loading='lazy';label.append(cb,img);gallery.append(label);});
    if(gallery.childElementCount){preview.append(text('h5','Imágenes encontradas (selecciona las que tienes derecho a usar)'),gallery);}
    preview.hidden=false;actions.hidden=false;
  }
  run.addEventListener('click',async()=>{
    const link=url.value.trim();if(!link){status.textContent='Pega primero el enlace de Amazon.';url.focus();return;}
    run.disabled=true;status.textContent='Consultando Amazon y preparando la ficha…';preview.hidden=true;actions.hidden=true;current=null;
    try{
      const {data:sessionData}=await authClient.auth.getSession();const token=sessionData?.session?.access_token;
      if(!token)throw Error('Tu sesión expiró. Cierra sesión y vuelve a entrar al administrador.');
      const r=await fetch('/api/amazon-import',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({url:link})});
      const j=await r.json();if(!r.ok)throw Error(j.error||'No se pudo importar el enlace.');
      current=j;makePreview(j);status.textContent='Propuesta lista. Revisa la información y decide qué aplicar; nada se ha guardado todavía.';
    }catch(e){status.textContent=e.message||'Error al generar la ficha.';}
    finally{run.disabled=false;}
  });
  $('jpAmazonApply')?.addEventListener('click',()=>{
    if(!current)return;const s=current.source||{},g=current.generated||{};
    const set=(id,v)=>{if(v&&$(id))$(id).value=v;};
    set('pName',g.name||s.name);set('pBrand',g.brand||s.brand);set('pModel',g.model||s.model);
    const parts=[g.description||s.description||''];
    if(g.features?.length)parts.push('CARACTERÍSTICAS\\n'+g.features.map(x=>'• '+x).join('\\n'));
    if(g.compatibility?.length)parts.push('COMPATIBILIDAD\\n'+g.compatibility.map(x=>'• '+x).join('\\n'));
    if(g.specifications?.length)parts.push('ESPECIFICACIONES TÉCNICAS\\n'+g.specifications.map(x=>`${x.label}: ${x.value}`).join('\\n'));
    if(g.caution)parts.push('IMPORTANTE\\n'+g.caution);
    $('pDescription').value=parts.join('\\n\\n').slice(0,1000);
    status.textContent='Datos aplicados al formulario. Pulsa «Guardar producto» cuando termines de revisar.';
  });
  $('jpAmazonImagePermission')?.addEventListener('change',e=>{$('jpAmazonApplyImages').disabled=!e.target.checked;});
  $('jpAmazonApplyImages')?.addEventListener('click',()=>{
    if(!current||!$('jpAmazonImagePermission').checked)return;
    const selected=[...preview.querySelectorAll('.jp-amazon-image-choice:checked')].map(x=>x.value);
    if(!selected.length){status.textContent='Selecciona al menos una imagen.';return;}
    $('pImage').value=selected[0];$('pGalleryImages').value=selected.slice(1).join('\\n');
    $('pGalleryImages').dispatchEvent(new Event('input'));status.textContent='URLs de imágenes aplicadas al formulario. Recuerda que no se han descargado ni alojado en JIMPORT.';
  });
  $('jpAmazonCopy')?.addEventListener('click',async()=>{
    if(!current)return;const s=current.source||{},g=current.generated||{};
    const payload={name:g.name||s.name,brand:g.brand||s.brand,model:g.model||s.model,description:g.description||s.description,features:g.features||[],compatibility:g.compatibility||[],specifications:g.specifications||[],source_url:s.url,image_urls:s.images||[]};
    try{await navigator.clipboard.writeText(JSON.stringify(payload,null,2));status.textContent='Ficha completa copiada al portapapeles.';}catch{status.textContent='No se pudo copiar automáticamente. Revisa los permisos del navegador.';}
  });
})();
