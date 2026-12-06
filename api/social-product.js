// Public, product-specific Open Graph page. Reuses the public catalog, never private data.
const catalog = require('./meta-catalog');
const SITE = 'https://jimport-web.vercel.app';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseCSV(s){
  const rows=[];let row=[],value='',quoted=false;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(c==='"'){if(quoted&&s[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
    else if(c===','&&!quoted){row.push(value);value='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(value);if(row.some(Boolean))rows.push(row);row=[];value='';}
    else value+=c;
  }
  if(value||row.length){row.push(value);rows.push(row);}
  const keys=rows.shift()||[];if(keys[0])keys[0]=keys[0].replace(/^\uFEFF/,'');
  return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]||''])));
}
function html(p,id){
  const destination=SITE+'/?producto='+id, share=SITE+'/api/social-product?id='+id;
  const title=p.title+' | JIMPORT', price=p.availability==='in stock'?'$'+p.price.replace(' USD',''):'Consulta disponibilidad';
  const description=(price+' · '+p.description).replace(/\s+/g,' ').slice(0,220);
  let image='';try{const u=new URL(p.image_link);if(u.protocol==='https:'&&!u.username&&!u.password)image=u.href;}catch{}
  const imageMeta=image?'<meta property="og:image" content="'+esc(image)+'"><meta name="twitter:card" content="summary_large_image">':'';
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(share)+'"><meta property="og:type" content="website"><meta property="og:site_name" content="JIMPORT">'+imageMeta+'<link rel="canonical" href="'+esc(share)+'"></head><body><main><h1>'+esc(title)+'</h1>'+(image?'<img src="'+esc(image)+'" alt="'+esc(p.title)+'" style="max-width:100%;max-height:55vh">':'')+'<p>'+esc(price)+'</p><a href="'+esc(destination)+'">Abrir ficha en JIMPORT</a></main><script>location.replace('+JSON.stringify(destination)+');</script></body></html>';
}
module.exports=async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return res.status(405).send('Method not allowed');}
  const id=req.query?.id;
  if(typeof id!=='string'||!UUID.test(id))return res.status(400).send('Producto inválido');
  let status=0,csv='';
  const mock={setHeader(){},status(n){status=n;return this;},send(s){csv=s;return this;},end(){return this;}};
  try{
    await catalog({method:'GET'},mock);
    if(status!==200)throw Error('Catálogo no disponible');
    const p=parseCSV(csv).find(x=>x.id.toLowerCase()===id.toLowerCase());
    if(!p)return res.status(404).send('Producto no disponible');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Cache-Control','public, s-maxage=300, max-age=0');
    return req.method==='HEAD'?res.status(200).end():res.status(200).send(html(p,id));
  }catch{return res.status(503).send('Catálogo temporalmente no disponible');}
};
