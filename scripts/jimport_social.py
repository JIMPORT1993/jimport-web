"""JIMPORT: one current eligible queued product per run, independent channel status."""
import csv, io, json, os, sys, time, urllib.request, urllib.parse, urllib.error, hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

SITE = 'https://jimport-web.vercel.app'
ROOT = Path(__file__).resolve().parents[1]
W,H=1080,1350
def http(url, *, data=None, method=None, headers=None, timeout=35, limit=25_000_000):
    req=urllib.request.Request(url,data=data,method=method,headers={'User-Agent':'JIMPORT-Social/1.0',**(headers or {})})
    try:
        with urllib.request.urlopen(req,timeout=timeout) as r:
            body=r.read(limit+1)
            if len(body)>limit: raise RuntimeError('Respuesta excede límite de tamaño')
            return body
    except urllib.error.HTTPError as e:
        # No imprimir URLs, tokens ni detalles sensibles de las respuestas.
        raise RuntimeError(f'HTTP {e.code}') from None

def font(size, bold=False):
    p='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
    return ImageFont.truetype(p,size)
def fit(draw, value, width, start, minimum=24):
    for size in range(start,minimum-1,-2):
        f=font(size,True)
        if draw.textlength(value,font=f)<=width:return f
    return font(minimum,True)
def wrap(draw, value, f, width):
    lines=[]; line=''
    for word in value.split():
        candidate=(line+' '+word).strip()
        if draw.textlength(candidate,font=f)>width and line:
            lines.append(line);line=word
        else:line=candidate
    if line:lines.append(line)
    return lines

def render(p, photo, logo=None):
    im=Image.new('RGB',(W,H),'#0b1224'); d=ImageDraw.Draw(im)
    # Deep navy gradient, restrained cyan/violet accent and spacious product field.
    for y in range(H):
        t=y/H
        d.line((0,y,W,y),fill=(int(10+13*t),int(16+15*t),int(32+25*t)))
    d.rounded_rectangle((55,45,W-55,H-45),radius=44,outline='#354b73',width=2)
    d.rectangle((72,63,180,71),fill='#6de2ff')
    d.text((78,91),'JIMPORT',font=font(48,True),fill='white')
    d.text((79,151),'TECNOLOGÍA PREMIUM',font=font(22,True),fill='#a7c9e8')
    if logo:
        lg=ImageOps.contain(logo.convert('RGBA'),(134,96)); im.paste(lg,(W-85-lg.width,90),lg)
    d.rounded_rectangle((75,213,1005,858),radius=36,fill='#ffffff')
    src=ImageOps.exif_transpose(photo).convert('RGBA')
    src=ImageOps.contain(src,(850,560),method=Image.Resampling.LANCZOS)
    im.paste(src,((W-src.width)//2,213+(645-src.height)//2),src)
    brand=(p.get('brand') or 'JIMPORT')[:44].upper()
    d.text((78,891),brand,font=fit(d,brand,920,28),fill='#6de2ff')
    title=p['title']
    for sz in range(46,25,-2):
        f=font(sz,True); lines=wrap(d,title,f,920)
        if len(lines)<=3 and all(d.textlength(x,font=f)<=920 for x in lines):break
    else:
        f=font(26,True); lines=wrap(d,title,f,920)[:3]
        lines=[x if len(x)<70 else x[:67]+'…' for x in lines]
    y=937
    for line in lines[:3]:d.text((78,y),line,font=f,fill='#ffffff');y+=sz+8
    price=p['price'].replace(' USD','')
    d.text((78,1115),'$'+price,font=fit(d,'$'+price,580,75),fill='#ffffff')
    d.text((80,1200),'Precio al publicar · consulta disponibilidad',font=font(22),fill='#a7c9e8')
    d.rounded_rectangle((698,1126,998,1190),radius=20,fill='#6de2ff')
    d.text((848,1158),'VER CATÁLOGO',font=font(24,True),anchor='mm',fill='#102037')
    d.text((W//2,1273),'jimport-web.vercel.app',font=font(25,True),anchor='mm',fill='#e5efff')
    out=io.BytesIO();im.save(out,'JPEG',quality=91,optimize=True);return out.getvalue()

def caption(p, channel):
    desc=' '.join(p.get('description','').split())
    if len(desc)>280:desc=desc[:277].rsplit(' ',1)[0]+'…'
    link=p['link'] if channel=='facebook' else 'Catálogo y precios vigentes: enlace del perfil.'
    return f"⚡ Nuevo en JIMPORT\n{p['title']}\n{desc}\nPrecio al publicar: ${p['price'].replace(' USD','')} USD. Consulta stock y precio actual antes de comprar.\n{link}\n#JIMPORT #TecnologíaPremium #Ecuador"

def feed():
    raw=http(SITE+'/api/meta-catalog.csv')
    rows=list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
    if not rows or not {'id','title','price','image_link','availability','link'}.issubset(rows[0]):raise RuntimeError('Feed vacío o inválido')
    return {p['id']:p for p in rows if p['availability']=='in stock' and p['image_link'].startswith('https://')}

class Worker:
    def __init__(self):
        self.base=os.environ['SUPABASE_URL'].rstrip('/')
        key=os.environ['SUPABASE_SERVICE_KEY']
        self.headers={'apikey':key,'Authorization':'Bearer '+key,'Content-Type':'application/json'}
        self.version=os.getenv('META_GRAPH_VERSION') or 'v27.0'
        if not self.version.startswith('v') or not self.version[1:].replace('.','').isdigit():raise RuntimeError('Versión Graph inválida')
        self.page=os.getenv('META_PAGE_ID','');self.ig=os.getenv('META_IG_ID','')
        self.fb_token=os.getenv('META_PAGE_TOKEN','');self.ig_token=os.getenv('META_IG_TOKEN','')
    def rest(self,path,method=None,data=None):
        raw=http(self.base+'/rest/v1/'+path,method=method,headers={**self.headers,'Prefer':'return=representation'},data=json.dumps(data).encode() if data is not None else None)
        return json.loads(raw or b'[]')
    def update(self,id,values,guard=''):
        from datetime import datetime, timezone
        values['updated_at']=datetime.now(timezone.utc).isoformat()
        return self.rest('jimport_social_queue?product_id=eq.'+urllib.parse.quote(id)+guard,'PATCH',values)
    def graph(self,path,token,data=None):
        # Tokens only in authorization header, never URL or logs.
        url='https://graph.facebook.com/'+self.version+'/'+path
        body=urllib.parse.urlencode(data).encode() if data is not None else None
        result=json.loads(http(url,data=body,headers={'Authorization':'Bearer '+token,'Content-Type':'application/x-www-form-urlencoded'}))
        if 'error' in result:raise RuntimeError('Meta devolvió un error')
        return result
    def upload(self,id,jpeg):
        name=id+'-'+hashlib.sha256(jpeg).hexdigest()[:16]+'.jpg'
        path='jimport-social/'+name
        http(self.base+'/storage/v1/object/'+path,method='POST',headers={**self.headers,'Content-Type':'image/jpeg','x-upsert':'true'},data=jpeg)
        return self.base+'/storage/v1/object/public/'+path
    def publish(self, channel, p, url):
        if channel=='facebook':
            return self.graph(self.page+'/photos',self.fb_token,{'url':url,'caption':caption(p,channel),'published':'true'})['id']
        container=self.graph(self.ig+'/media',self.ig_token,{'image_url':url,'caption':caption(p,channel)})['id']
        for _ in range(10):
            status=self.graph(container+'?fields=status_code',self.ig_token).get('status_code')
            if status=='FINISHED':break
            if status in ('ERROR','EXPIRED'):raise RuntimeError('Instagram no procesó la imagen')
            time.sleep(5)
        else:raise RuntimeError('Instagram sigue procesando la imagen')
        return self.graph(self.ig+'/media_publish',self.ig_token,{'creation_id':container})['id']
    def run(self,dry=False):
        eligible=feed()
        rows=self.rest('jimport_social_queue?select=*&or=(facebook_status.eq.pending,instagram_status.eq.pending)&order=queued_at.asc&limit=1000')
        candidates=[r for r in rows if r['product_id'] in eligible and (dry or (r['facebook_status']=='pending' and self.page and self.fb_token) or (r['instagram_status']=='pending' and self.ig and self.ig_token))]
        if not candidates:
            print('No hay productos disponibles para publicar en esta ejecución.');return
        Image.MAX_IMAGE_PIXELS=30_000_000
        logo_path=ROOT/'assets/logo-jimport.png'
        logo=Image.open(logo_path) if logo_path.exists() else None
        selected=None
        for candidate in candidates[:5]:
            p=eligible[candidate['product_id']]
            urls=[p['image_link']]+p.get('additional_image_link','').split(',')
            for image_url in dict.fromkeys(urls[:3]):
                if not image_url.startswith('https://'):continue
                try:
                    photo=Image.open(io.BytesIO(http(image_url,timeout=8)))
                    jpeg=render(p,photo,logo)
                    selected=candidate;break
                except Exception:
                    continue
            if selected:break
            if not dry:self.update(p['id'],{'last_error':'No se pudo leer una foto pública. Revisar enlace de imagen.'})
        if not selected:
            raise RuntimeError('No se pudo generar imagen para los productos elegibles')
        if dry:
            print('Prueba correcta: imagen generada, no se publicó ni modificó la cola.'); Path('jimport-social-preview.jpg').write_bytes(jpeg);return
        url=self.upload(p['id'],jpeg)
        for channel,enabled in [('facebook',self.page and self.fb_token),('instagram',self.ig and self.ig_token)]:
            key=channel+'_status'
            if not enabled or selected[key]!='pending':continue
            # Compare-and-set before external call: uncertain results never auto-retry.
            if not self.update(p['id'],{key:'publishing'},'&'+key+'=eq.pending'):continue
            try:
                post_id=self.publish(channel,p,url)
            except Exception as exc:
                self.update(p['id'],{key:'review','last_error':channel+': '+(str(exc)[:160] if isinstance(exc,RuntimeError) else type(exc).__name__)})
                print(channel+': revisión necesaria.');continue
            self.update(p['id'],{key:'published',channel+'_post_id':str(post_id)})
            print(channel+': publicado.')
if __name__=='__main__':
    try:Worker().run(os.getenv('DRY_RUN')=='1')
    except Exception as e:
        print('Error de sincronización: '+(str(e)[:180] if isinstance(e,RuntimeError) else type(e).__name__),file=sys.stderr);sys.exit(1)
