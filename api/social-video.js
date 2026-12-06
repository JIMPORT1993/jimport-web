// Public landing page for a JIMPORT Studio video.
// Social crawlers receive Open Graph metadata; visitors can watch the video and open the exact product.
const catalog = require('./meta-catalog');
const SITE = 'https://jimport-web.vercel.app';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseCSV(s){
 const rows=[];let row=[],value='',quoted=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(value);value='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(value);if(row.some(Boolean))rows.push(row);row=[];value='';}else value+=c;}
 if(value||row.length){row.push(value);rows.push(row);}const keys=rows.shift()||[];if(keys[0])keys[0]=keys[0].replace(/^\uFEFF/,'');return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]||''])));
}
module.exports = async (req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
 const id=req.query?.id;if(typeof id!=='string'||!UUID.test(id))return res.status(400).send('Video no válido');
 const url=(process.env.SUPABASE_URL||'https://jzthabpvevvustttlreb.supabase.co')+'/rest/v1/jimport_studio_videos?id=eq.'+encodeURIComponent(id)+'&is_published=eq.true&select=id,product_id,title,caption,video_url&limit=1';
 const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||'sb_publishable_i90Ns7-JD-iNInfajvHy8Q_3_TzOMUK';
 try{
  const vr=await fetch(url,{headers:{apikey:key,Authorization:'Bearer '+key}});
  if(!vr.ok)throw Error('Video registry unavailable');
  const videos=await vr.json(),v=videos[0];if(!v)return res.status(404).send('Video no disponible');
  let status=0,csv='';
  const mock={setHeader(){},status(n){status=n;return this;},send(s){csv=s;return this;},end(){return this;}};
  await catalog({method:'GET'},mock);if(status!==200)throw Error('Catalog unavailable');
  const p=parseCSV(csv).find(x=>x.id.toLowerCase()===String(v.product_id).toLowerCase());
  if(!p)return res.status(404).send('Producto no disponible');
  const videoUrl=String(v.video_url||'');let video='';
  try{const u=new URL(videoUrl);if(u.protocol==='https:'&&u.hostname.endsWith('.supabase.co'))video=u.href;}catch{}
  if(!video)return res.status(404).send('Video no disponible');
  let image='';try{const u=new URL(p.image_link);if(u.protocol==='https:')image=u.href;}catch{}
  const destination=SITE+'/?producto='+encodeURIComponent(p.id),share=SITE+'/api/social-video?id='+encodeURIComponent(v.id);
  const title=(v.title||p.title)+' | JIMPORT';
  const description=String(v.caption||('Mira el video de '+p.title+' y conoce el producto en JIMPORT.')).replace(/\s+/g,' ').slice(0,220);
  const price=p.availability==='in stock'?'$'+String(p.price||'').replace(' USD',''):'Consulta disponibilidad';
  const body='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(share)+'"><meta property="og:type" content="video.other"><meta property="og:site_name" content="JIMPORT">'+(image?'<meta property="og:image" content="'+esc(image)+'">':'')+'<meta property="og:video" content="'+esc(video)+'"><meta property="og:video:secure_url" content="'+esc(video)+'"><meta property="og:video:type" content="video/mp4"><meta name="twitter:card" content="player"><meta name="twitter:player:stream" content="'+esc(video)+'"><meta name="twitter:player:stream:content_type" content="video/mp4"><style>*{box-sizing:border-box}body{margin:0;background:#090d17;color:#f8fafc;font:16px system-ui,sans-serif}.wrap{max-width:900px;margin:auto;padding:28px 18px 48px}.brand{color:#d77bff;font-weight:800;letter-spacing:.14em;font-size:13px}.card{background:#151d2d;border:1px solid #303d55;border-radius:22px;padding:22px;margin-top:18px}h1{font-size:clamp(26px,5vw,42px);line-height:1.08;margin:10px 0}p{color:#b9c4d7;line-height:1.55}.video{width:100%;max-height:72vh;background:#000;border-radius:14px;display:block;margin:18px auto;object-fit:contain}.product{display:flex;gap:16px;align-items:center;margin:18px 0}.product img{width:100px;height:100px;object-fit:contain;background:#fff;border-radius:12px}.price{font-size:22px;font-weight:800}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}a,button{border:0;border-radius:12px;padding:14px 18px;font:700 15px system-ui;text-decoration:none;cursor:pointer}.primary{background:#bb55e8;color:#fff}.secondary{background:#26344b;color:#fff}.foot{font-size:12px;color:#8290a8;margin-top:24px}</style></head><body><main class="wrap"><div class="brand">JIMPORT · TECNOLOGÍA PREMIUM</div><section class="card"><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p><video class="video" controls playsinline preload="metadata" poster="'+esc(image)+'"><source src="'+esc(video)+'" type="video/mp4">Tu navegador no puede reproducir este video.</video><div class="product">'+(image?'<img src="'+esc(image)+'" alt="'+esc(p.title)+'">':'')+'<div><strong>'+esc(p.title)+'</strong><div class="price">'+esc(price)+'</div><p>Consulta detalles y disponibilidad en nuestra tienda.</p></div></div><div class="actions"><a class="primary" href="'+esc(destination)+'">Ver producto en JIMPORT</a><button class="secondary" id="share">Compartir video</button></div></section><p class="foot">JIMPORT Ecuador · '+esc(SITE.replace('https://',''))+'</p></main><script>document.getElementById("share").addEventListener("click",async()=>{const data={title:'+JSON.stringify(title)+',text:'+JSON.stringify(description)+',url:'+JSON.stringify(share)+'};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);alert("Enlace copiado");}}catch(e){}});</script></body></html>';
  res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=60, max-age=0');
  return req.method==='HEAD'?res.status(200).end():res.status(200).send(body);
 }catch(e){return res.status(503).send('No se pudo cargar el video. Verifica la configuración de JIMPORT Studio.');}
};
