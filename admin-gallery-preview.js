/* JIMPORT: vista previa y edición visual de las imágenes de galería desde el panel. */
(()=>{
 const main=document.getElementById('pImage'),field=document.getElementById('pGalleryImages'),preview=document.getElementById('jimportGalleryPreview');
 if(!main||!field||!preview)return;
 const valid=v=>/^https:\/\//i.test(v.trim());
 function render(){
  const urls=[main.value.trim(),...field.value.split(/\r?\n/).map(x=>x.trim()).filter(valid)].filter(valid);
  const unique=[...new Set(urls)].slice(0,13);
  preview.innerHTML=unique.length?`<div class="jimport-gallery-preview-grid">${unique.map((url,i)=>`<figure><img src="${url.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" alt="Vista previa ${i+1}" loading="lazy"><figcaption>${i===0?'Portada':`Foto ${i}`}</figcaption>${i>0?`<button type="button" data-remove-gallery="${i-1}" aria-label="Quitar fotografía ${i}">Quitar</button>`:''}</figure>`).join('')}</div><small>${unique.length} fotografía(s) · máximo recomendado: 7 por producto</small>`:'<p class="jimport-gallery-empty">Añade enlaces HTTPS para previsualizar las fotografías aquí.</p>';
  preview.querySelectorAll('[data-remove-gallery]').forEach(btn=>btn.addEventListener('click',()=>{const lines=field.value.split(/\r?\n/).map(x=>x.trim()).filter(valid);const url=unique[Number(btn.dataset.removeGallery)+1];field.value=lines.filter(line=>line!==url).join('\n');render();}));
  preview.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{img.closest('figure').classList.add('is-broken');img.alt='No se pudo cargar esta imagen';}));
 }
 main.addEventListener('input',render);field.addEventListener('input',render);document.getElementById('newProduct')?.addEventListener('click',()=>setTimeout(render,0));
 const observer=new MutationObserver(()=>{if(!document.getElementById('productForm')?.hidden)render();});observer.observe(document.getElementById('productForm')||preview,{attributes:true,attributeFilter:['hidden']});
 render();
})();
