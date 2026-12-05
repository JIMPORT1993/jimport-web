"""JIMPORT: one current eligible queued product per run, confirmed two-channel Make publication."""
import csv, io, json, os, sys, re, urllib.request, urllib.parse, urllib.error, hashlib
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
    link=p['link']+'\nEn Instagram: consulta el enlace del perfil.'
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
        self.make_url=os.getenv('MAKE_WEBHOOK_URL','').strip()
        self.make_key=os.getenv('MAKE_WEBHOOK_KEY','').strip()
    def check_make(self):
        if not re.fullmatch(r'https://hook(?:[.][a-z0-9-]+)?[.]make[.]com/[a-zA-Z0-9_-]+',self.make_url) or not self.make_key:
            raise RuntimeError('Configura URL y clave privada del webhook de Make')
    def rest(self,path,method=None,data=None):
        raw=http(self.base+'/rest/v1/'+path,method=method,headers={**self.headers,'Prefer':'return=representation'},data=json.dumps(data).encode() if data is not None else None)
        return json.loads(raw or b'[]')
    def update(self,id,values,guard=''):
        from datetime import datetime, timezone
        values['updated_at']=datetime.now(timezone.utc).isoformat()
        return self.rest('jimport_social_queue?product_id=eq.'+urllib.parse.quote(id)+guard,'PATCH',values)
    def upload(self,id,jpeg):
        name=id+'-'+hashlib.sha256(jpeg).hexdigest()[:16]+'.jpg'
        path='jimport-social/'+name
        http(self.base+'/storage/v1/object/'+path,method='POST',headers={**self.headers,'Content-Type':'image/jpeg','x-upsert':'true'},data=jpeg)
        return self.base+'/storage/v1/object/public/'+path
    def publish(self,p,url):
        payload={'product_id':p['id'],'title':p['title'],'caption':p.get('approved_caption') or caption(p,'both'),
                 'price':p['price'],'image_url':url,'product_url':p['link'],'test':False}
        req=urllib.request.Request(self.make_url, data=json.dumps(payload,ensure_ascii=False).encode('utf-8'),
            method='POST',headers={'x-make-apikey':self.make_key,'Content-Type':'application/json'})
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self,*args,**kwargs):return None
        try:
            with urllib.request.build_opener(NoRedirect()).open(req,timeout=65) as resp:
                if resp.status!=200 or resp.read(4097).strip()!=b'JIMPORT_PUBLICADO':
                    raise RuntimeError('Make no confirmó las dos publicaciones')
        except urllib.error.HTTPError as exc:
            raise RuntimeError('Make HTTP '+str(exc.code)) from None
    def run(self,dry=False):
        if not dry:self.check_make()
        eligible=feed()
        rows=self.rest('jimport_social_queue?select=*&approved_at=not.is.null&facebook_status=eq.pending&instagram_status=eq.pending&order=approved_at.asc&limit=1000')
        selected=None
        for r in rows:
            p=eligible.get(r['product_id'])
            if not p or not r.get('approved_at') or r.get('facebook_status')!='pending' or r.get('instagram_status')!='pending':continue
            path=r.get('approved_image_path') or ''
            digest=r.get('approved_hash') or ''
            message=r.get('approved_caption') or ''
            if not re.fullmatch(r'approved/'+re.escape(r['product_id'])+r'/[0-9a-f-]{36}[.]jpg',path):continue
            if not re.fullmatch(r'[a-f0-9]{64}',digest) or not message.strip() or len(message)>2200:continue
            if p['price'] != r.get('approved_price'):
                print('Precio cambiado: requiere nueva aprobación.',p['id']);continue
            url=self.base+'/storage/v1/object/public/jimport-social/'+path
            jpeg=http(url,limit=8_388_608)
            if hashlib.sha256(jpeg).hexdigest()!=digest:raise RuntimeError('La imagen aprobada cambió; no se publica.')
            with Image.open(io.BytesIO(jpeg)) as pic:
                if pic.format!='JPEG' or pic.size!=(1080,1350):raise RuntimeError('Diseño aprobado inválido.')
                pic.verify()
            selected=r
            p=dict(p,approved_caption=message)
            break
        if not selected:
            print('No hay productos aprobados y disponibles. No se publica nada.');return
        if dry:
            Path('jimport-social-preview.jpg').write_bytes(jpeg)
            print('Simulación: diseño aprobado verificado; no se publicó.');return
        guard='&facebook_status=eq.pending&instagram_status=eq.pending&approved_at=not.is.null&approved_image_path=eq.'+urllib.parse.quote(path,safe='')+'&approved_hash=eq.'+digest
        if not self.update(p['id'],{'facebook_status':'publishing','instagram_status':'publishing'},guard):
            print('Aprobación retirada o modificada. No se publica.');return
        publishing_guard='&facebook_status=eq.publishing&instagram_status=eq.publishing'
        try:
            self.publish(p,url)
        except Exception as exc:
            self.update(p['id'],{'facebook_status':'review','instagram_status':'review',
                'last_error':'Make: resultado no confirmado. Verifica ambas redes antes de reintentar.'},publishing_guard)
            raise RuntimeError('Publicación no confirmada; revisar Make y las dos redes. No se reintentará automáticamente.') from None
        self.update(p['id'],{'facebook_status':'published','instagram_status':'published','last_error':None},publishing_guard)
        print('Make confirmó ambas publicaciones.')
if __name__=='__main__':
    try:Worker().run(os.getenv('DRY_RUN')=='1')
    except Exception as e:
        print('Error de sincronización: '+(str(e)[:180] if isinstance(e,RuntimeError) else type(e).__name__),file=sys.stderr);sys.exit(1)
