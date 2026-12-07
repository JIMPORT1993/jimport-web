(() => {
'use strict';
const $=id=>document.getElementById(id),cfg=window.JIMPORT_CONFIG;
(async()=>{
 try{
  if(!cfg||!window.supabase)throw Error('No se pudo cargar el catálogo.');
  const id=new URLSearchParams(location.search).get('id');
  if(!/^[0-9a-f-]{36}$/i.test(id||''))throw Error('El enlace de esta campaña no es válido.');
  const db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  const {data:campaign,error}=await db.from('jimport_ai_campaigns')
   .select('id,product_id,title,caption,image_path,created_at,status')
   .eq('id',id).in('status',['approved','partially_published','published']).maybeSingle();
  if(error)throw error;
  if(!campaign)throw Error('Esta campaña todavía no está publicada o ya no está disponible.');
  const {data:items,error:itemError}=await db.from('jimport_ai_campaign_items')
   .select('id,product_id,title_snapshot,brand_snapshot,description_snapshot,image_url,product_url,position')
   .eq('campaign_id',id).order('position');
  if(itemError)throw itemError;
  const image=db.storage.from('jimport-ai-campaigns').getPublicUrl(campaign.image_path).data.publicUrl;
  if(/\.mp4$/i.test(campaign.image_path)){$('heroImageLink').hidden=true;$('heroImage').hidden=true;$('heroVideo').src=image;$('heroVideo').muted=true;$('heroVideo').loop=true;$('heroVideo').hidden=false;$('heroVideo').play().catch(()=>{});}else{$('heroImage').src=image;$('heroImage').alt=campaign.title;}
  $('campaignTitle').textContent=campaign.title;
  $('campaignCaption').textContent=campaign.caption||'Descubre los detalles y productos relacionados en nuestro catálogo.';
  const primaryLink=$('primaryProductLink');
  const primary=items?.find(item=>item.product_id===campaign.product_id);
  primaryLink.href=primary?.product_url||'/?producto='+encodeURIComponent(campaign.product_id);
  $('heroImageLink').href=primaryLink.href;
  primaryLink.textContent='Comprar '+campaign.title+' ↗';
  const track=$('track');
  for(const item of items||[]){
   const card=document.createElement('article');card.className='card';
   const img=document.createElement('img');img.src=item.image_url;img.alt=item.title_snapshot;img.loading='lazy';
   const imageLink=document.createElement('a');imageLink.href=item.product_url;imageLink.rel='noopener';imageLink.setAttribute('aria-label','Abrir ficha de '+item.title_snapshot);imageLink.append(img);
   const body=document.createElement('div');body.className='card-body';
   const title=document.createElement('h3');title.textContent=item.title_snapshot;
   const desc=document.createElement('p');desc.textContent=(item.brand_snapshot?item.brand_snapshot+' · ':'')+(item.description_snapshot||'Consulta los detalles en nuestra ficha.');
   const link=document.createElement('a');link.href=item.product_url;link.textContent='Ver producto ↗';link.rel='noopener';
   body.append(title,desc,link);card.append(imageLink,body);track.append(card);
  }
  $('prev').onclick=()=>track.scrollBy({left:-track.clientWidth*.8,behavior:'smooth'});
  $('next').onclick=()=>track.scrollBy({left:track.clientWidth*.8,behavior:'smooth'});
  $('loading').hidden=true;$('campaign').hidden=false;
 }catch(e){$('loading').textContent=e.message;}
})();
})();