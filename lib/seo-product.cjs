// SEO HTML inicial para todas las visitas, no solo Googlebot.
const fs = require('node:fs');
const path = require('node:path');
const SITE = 'https://jimport-web.vercel.app/';
const LOGO = SITE + 'assets/logo-google.png';
const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
function imageUrl(value) {
  try {
    const url = new URL(value, SITE);
    return ['http:', 'https:'].includes(url.protocol) && value ? url.href : '';
  } catch { return ''; }
}
function renderProductPage(p, template = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8')) {
  const name = text(p.name) || 'Producto JIMPORT';
  const brand = text(p.brand) || 'JIMPORT';
  const model = text(p.model);
  const description = text(p.description) || [name, brand, model, 'Consulta disponibilidad y asesoría en JIMPORT, Latacunga, Ecuador.'].filter(Boolean).join(' · ');
  const meta = description.slice(0, 300);
  const url = SITE + '?producto=' + encodeURIComponent(p.id);
  const title = name + ' | ' + brand + ' | JIMPORT Ecuador';
  const image = imageUrl(p.image_url);
  const data = {'@context':'https://schema.org','@type':'Product',name,brand:{'@type':'Brand',name:brand},description:meta,url};
  if (image) data.image = [image];
  if (p.sku) data.sku = String(p.sku);
  // El precio vigente depende de la campaña y modo de venta; app.js añade el Offer real.
  // Se muestra información del producto durante la carga o si el visitante no tiene JS.
  const fallback = '<section id="jimportSeoProduct" class="section" aria-label="Ficha del producto"><div style="max-width:900px;margin:16px auto;padding:16px"><h1>' + esc(name) + '</h1><p>' + esc([brand, model].filter(Boolean).join(' · ')) + '</p>' + (image ? '<img src="' + esc(image) + '" alt="' + esc(name) + '" style="max-width:100%;max-height:280px;object-fit:contain">' : '') + '<p>' + esc(description) + '</p><p>Consulta el precio vigente y la disponibilidad en JIMPORT.</p><a href="/">Ver catálogo completo</a></div></section>';
  const setMeta = (html, property, content) => html.replace(new RegExp('<meta property="og:' + property + '" content="[^"]*"\\s*>'), () => '<meta property="og:' + property + '" content="' + esc(content) + '">');
  let html = template.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + '</title>')
    .replace(/<link rel="canonical" href="[^"]*">/, () => '<link rel="canonical" href="' + esc(url) + '">')
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(meta) + '">')
    .replace('</head>', () => '<script id="jimportProductSchema" type="application/ld+json">' + json(data) + '</script></head>')
    .replace('<!-- JIMPORT_SEO_FICHA -->', () => fallback);
  for (const [property, value] of Object.entries({type:'product',title,description:meta,url,image:image||LOGO})) html = setMeta(html, property, value);
  return html;
}
const errorPage = (title, message, robots = '') => '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + ' | JIMPORT</title>' + robots + '</head><body><main><h1>' + esc(title) + '</h1><p>' + esc(message) + '</p><a href="/">Volver a JIMPORT</a></main></body></html>';
const productNotFound = () => errorPage('Producto no disponible', 'Esta ficha no existe o ya no se encuentra publicada.', '<meta name="robots" content="noindex">');
const serviceUnavailable = () => errorPage('Catálogo temporalmente no disponible', 'No pudimos recuperar esta ficha. Intenta nuevamente en unos momentos.');
module.exports = { validId, renderProductPage, productNotFound, serviceUnavailable };
