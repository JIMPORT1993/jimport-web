"""JIMPORT ERP local SQLite DEMO. Standard library only; Python 3.10+."""
import argparse, base64, hashlib, json, os, re, secrets, sqlite3, threading, time, uuid, webbrowser
import subprocess
import fiscal
import sri5
import checkout
import roles
from http.cookies import SimpleCookie
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, quote
from xml.etree.ElementTree import Element, SubElement, tostring

KEY = 'jimport-erp-demo-v1'  # populated below from previous ERP's actual key
TABLES = ('products','customers','suppliers','sales','purchases','cash','journal','warranties','service','invoices','moves')
MAX_BODY=14_000_000
MAX_FILE=8_000_000

def stamp():
    return datetime.now(timezone.utc).isoformat(timespec='microseconds')

def jsonstr(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False)

def sha(b):
    return hashlib.sha256(b).hexdigest()

class Conflict(Exception): pass

class Store:
    def __init__(self,root):
        self.root=Path(root); self.root.mkdir(parents=True,exist_ok=True)
        self.path=self.root/'JIMPORT-DEMO.sqlite3'; self.backups=self.root/'Respaldos'; self.backups.mkdir(exist_ok=True)
        self.lock=threading.RLock()
        with self.connect() as c:
            c.execute('PRAGMA journal_mode=WAL')
            c.executescript("""
            CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY,value TEXT,revision INTEGER NOT NULL CHECK(revision>0),updated TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS history(revision INTEGER PRIMARY KEY,created TEXT NOT NULL,snapshot TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS records(kind TEXT NOT NULL,record_key TEXT NOT NULL,payload TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(kind,record_key));
            CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,kind TEXT NOT NULL,record_key TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,sha256 TEXT NOT NULL,created TEXT NOT NULL,content BLOB NOT NULL, UNIQUE(kind,record_key,sha256));
            CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,created TEXT NOT NULL,action TEXT NOT NULL,detail TEXT NOT NULL);
            """)
        backups=sorted(self.backups.glob('JIMPORT-DEMO-*.sqlite3'))
        self.last_backup=backups[-1].stat().st_mtime if backups else 0
        self.changed=True  # recover unbacked changes after unexpected shutdown
    def connect(self):
        c=sqlite3.connect(self.path,timeout=15)
        c.execute('PRAGMA foreign_keys=ON'); c.execute('PRAGMA busy_timeout=15000')
        return c
    def key_allowed(self,key):
        return key in (KEY,KEY+'-sync-state')
    def get(self,key):
        if not self.key_allowed(key): raise ValueError('Clave no permitida.')
        with self.connect() as c:
            row=c.execute('SELECT value,revision FROM kv WHERE key=?',(key,)).fetchone()
            return {'value':row[0],'revision':row[1]} if row else {'value':None,'revision':0}
    def check_snapshot(self,value):
        if not isinstance(value,str) or len(value.encode())>1_950_000: raise ValueError('Copia de prueba demasiado grande o inválida.')
        data=json.loads(value)
        if not isinstance(data,dict) or data.get('mode')!='DEMO' or data.get('version')!=1: raise ValueError('Solo registros DEMO versión 1.')
        if any(not isinstance(data.get(k),list) or any(not isinstance(x,dict) for x in data[k]) for k in TABLES): raise ValueError('Estructura de copia inválida.')
        for p in data['products']:
            if not isinstance(p.get('id'),str) or any(type(p.get(k)) is not int or p[k]<0 for k in ('stock','cost','price')): raise ValueError('Producto inválido.')
        return data
    def put(self,key,value,expected):
        if not self.key_allowed(key) or type(expected) is not int or expected<0: raise ValueError('Solicitud inválida.')
        if key==KEY:
            data=self.check_snapshot(value)
        else:
            if value is not None:
                if not isinstance(value,str) or len(value)>1024: raise ValueError('Revisión inválida.')
                m=json.loads(value)
                if not isinstance(m,dict) or not isinstance(m.get('owner'),str) or type(m.get('rev')) is not int or not re.fullmatch('[a-f0-9]{64}',m.get('hash','')): raise ValueError('Metadatos inválidos.')
            data=None
        with self.lock, self.connect() as c:
            c.execute('BEGIN IMMEDIATE')
            row=c.execute('SELECT value,revision FROM kv WHERE key=?',(key,)).fetchone()
            rev=row[1] if row else 0
            if expected!=rev: raise Conflict('Otra sesión cambió la base local. Recarga sin sobrescribir.')
            if row and row[0]==value: return {'revision':rev}
            rev+=1
            c.execute('INSERT INTO kv VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,revision=excluded.revision,updated=excluded.updated',(key,value,rev,stamp()))
            if data is not None:
                c.execute('INSERT INTO history VALUES(?,?,?)',(rev,stamp(),value))
                c.execute('DELETE FROM records')
                for kind in TABLES:
                    for i,record in enumerate(data[kind]):
                        # Some legacy records lack an id; index keeps every record without collision.
                        record_key=str(record.get('id') or f'row-{i}')
                        c.execute('INSERT INTO records VALUES(?,?,?,?)',(kind,record_key,jsonstr(record),rev))
                for invoice in data['invoices']:
                    self.archive_invoice(c,invoice)
                c.execute('INSERT INTO events(created,action,detail) VALUES(?,?,?)',(stamp(),'snapshot',f'Revisión {rev}'))
            self.changed=True
        try:self.maybe_backup()
        except Exception as e:print("Aviso respaldo:",e)
        return {'revision':rev}
    def archive_invoice(self,c,invoice):
        id=str(invoice.get('id',''))
        if not id: return
        # Generated drafts are archived once; no fiscal status is inferred.
        if c.execute("SELECT 1 FROM files WHERE kind='invoices' AND record_key=? AND name='borrador-interno.xml'",(id,)).fetchone(): return
        sale=invoice.get('sale') or {}; customer=invoice.get('customer') or {}
        root=Element('jimportBorrador',modo='DEMO',ambiente='1',validez='NINGUNA')
        SubElement(root,'referencia').text=str(invoice.get('ref',''))
        SubElement(root,'cliente').text=str(customer.get('name',''))
        SubElement(root,'estado').text='BORRADOR NO AUTORIZADO'
        detail=SubElement(root,'detalle')
        for item in sale.get('items',[]):
            node=SubElement(detail,'item')
            for name,key in [('codigo','sku'),('nombre','name'),('cantidad','qty')]: SubElement(node,name).text=str(item.get(key,''))
            SubElement(node,'precio').text=f"{item.get('price',0)/100:.2f}"
        for name,key in [('subtotal','net'),('impuesto','tax'),('total','total')]: SubElement(root,name).text=f"{sale.get(key,0)/100:.2f}"
        self.insert_file(c,'invoices',id,'borrador-interno.xml','application/xml',tostring(root,encoding='utf-8',xml_declaration=True))
        lines=['JIMPORT ERP DEMO','BORRADOR INTERNO - SIN VALIDEZ TRIBUTARIA','NO ES FACTURA AUTORIZADA POR EL SRI',f"Referencia: {invoice.get('ref','')}",f"Cliente ficticio: {customer.get('name','')}",f"Fecha: {invoice.get('date','')}",'']
        for item in sale.get('items',[]): lines.append(f"{item.get('qty',0)} x {item.get('name','')} | USD {item.get('price',0)/100:.2f} por unidad")
        lines += ['',f"Base: USD {sale.get('net',0)/100:.2f}",f"IVA de ensayo: USD {sale.get('tax',0)/100:.2f}",f"Total: USD {sale.get('total',0)/100:.2f}"]
        self.insert_file(c,'invoices',id,'borrador-interno.pdf','application/pdf',simple_pdf(lines))
    def insert_file(self,c,kind,record_key,name,mime,content):
        c.execute('INSERT OR IGNORE INTO files VALUES(?,?,?,?,?,?,?,?)',(uuid.uuid4().hex,kind,record_key,name,mime,sha(content),stamp(),sqlite3.Binary(content)))
    def upload(self,kind,record_key,name,content):
        if kind not in ('products','invoices','sales','purchases','service','warranties'): raise ValueError('Tipo no permitido.')
        if not isinstance(record_key,str) or len(record_key)>150: raise ValueError('Referencia inválida.')
        if not isinstance(name,str) or not name or len(name)>160 or '/' in name or '\\' in name or any(ord(x)<32 for x in name): raise ValueError('Nombre inválido.')
        if not isinstance(content,bytes) or not 0<len(content)<=MAX_FILE: raise ValueError('Máximo 8 MB por archivo.')
        suffix=Path(name).suffix.lower()
        if suffix in ('.jpg','.jpeg') and content.startswith(b'\xff\xd8\xff'): mime='image/jpeg'
        elif suffix=='.png' and content.startswith(b'\x89PNG\r\n\x1a\n'): mime='image/png'
        elif suffix=='.webp' and content[:4]==b'RIFF' and content[8:12]==b'WEBP': mime='image/webp'
        elif suffix=='.pdf' and content.startswith(b'%PDF-'): mime='application/pdf'
        elif suffix=='.xml' and content.lstrip().startswith(b'<') and b'<!DOCTYPE' not in content.upper() and b'<!ENTITY' not in content.upper(): mime='application/xml'
        else: raise ValueError('Solo JPG, PNG, WebP, PDF y XML válidos. No documentos reales.')
        with self.lock,self.connect() as c:
            c.execute('BEGIN IMMEDIATE')
            if not c.execute('SELECT 1 FROM records WHERE kind=? AND record_key=?',(kind,record_key)).fetchone(): raise ValueError('Registro no encontrado.')
            self.insert_file(c,kind,record_key,name,mime,content)
            c.execute('INSERT INTO events(created,action,detail) VALUES(?,?,?)',(stamp(),'archivo',f'{kind}: {name}'))
            self.changed=True
        try:self.maybe_backup()
        except Exception as e:print("Aviso respaldo:",e)
    def files(self):
        with self.connect() as c:
            rows=c.execute('SELECT id,kind,record_key,name,mime,sha256,created,length(content) FROM files ORDER BY created DESC').fetchall()
        return [dict(zip(('id','kind','record_key','name','mime','sha256','created','size'),r)) for r in rows]
    def file(self,id):
        with self.connect() as c:
            return c.execute('SELECT name,mime,content FROM files WHERE id=?',(id,)).fetchone()
    def product_photo(self,product):
        if not isinstance(product,str) or not product or len(product)>150:raise ValueError('Producto inválido.')
        with self.connect() as c:
            return c.execute("""SELECT f.mime,f.content FROM files f JOIN records r
                ON r.kind='products' AND r.record_key=f.record_key
                WHERE f.kind='products' AND f.record_key=? AND f.mime IN ('image/jpeg','image/png','image/webp')
                ORDER BY f.created DESC,f.rowid DESC LIMIT 1""",(product,)).fetchone()
    def stats(self):
        with self.connect() as c:
            rows=c.execute('SELECT kind,count(*) FROM records GROUP BY kind').fetchall()
            history=c.execute('SELECT revision,created,length(snapshot) FROM history ORDER BY revision DESC LIMIT 100').fetchall()
            count=c.execute('SELECT count(*) FROM history').fetchone()[0]
            files=c.execute('SELECT count(*) FROM files').fetchone()[0]
            events=c.execute('SELECT created,action,detail FROM events ORDER BY id DESC LIMIT 100').fetchall()
        return {'records':dict(rows),'revisions':count,'files':files,'history':[{'revision':r[0],'created':r[1],'size':r[2]} for r in history],'events':[{'created':r[0],'action':r[1],'detail':r[2]} for r in events],'backups':len(list(self.backups.glob('JIMPORT-DEMO-*.sqlite3'))),'lastBackup':datetime.fromtimestamp(self.last_backup,timezone.utc).isoformat() if self.last_backup else None}
    def history(self,revision):
        with self.connect() as c:
            row=c.execute('SELECT snapshot FROM history WHERE revision=?',(revision,)).fetchone()
            return row[0] if row else None
    def maybe_backup(self,force=False):
        with self.lock:
            if not force and (not self.changed or time.time()-self.last_backup<900): return None
            name='JIMPORT-DEMO-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'.sqlite3'
            final=self.backups/name; temp=final.with_suffix('.tmp')
            try:
                with closing(self.connect()) as src, closing(sqlite3.connect(temp)) as dst:
                    src.backup(dst)
                    if dst.execute('PRAGMA integrity_check').fetchone()[0]!='ok': raise ValueError('Respaldo no íntegro.')
                os.replace(temp,final);self.last_backup=time.time();self.changed=False
                return name
            finally:
                if temp.exists(): temp.unlink(missing_ok=True)
    def tick(self,stop):
        while not stop.wait(60):
            try:self.maybe_backup()
            except Exception as e:print('Aviso respaldo:',e)

def simple_pdf(lines):
    """Small multipage PDF, built with standard library, for internal demo copies."""
    import textwrap
    wrapped=[]
    for line in lines: wrapped.extend(textwrap.wrap(str(line),width=88) or [''])
    pages=[wrapped[i:i+45] for i in range(0,len(wrapped),45)] or [[]]
    objs=[b'<< /Type /Catalog /Pages 2 0 R >>',b'',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']
    kids=[]
    def literal(s):
        b=s.encode('cp1252','replace')
        return b.replace(b'\\',b'\\\\').replace(b'(',b'\\(').replace(b')',b'\\)').replace(b'\r',b' ').replace(b'\n',b' ')
    for page in pages:
        page_id=len(objs)+1;stream_id=page_id+1;kids.append(f'{page_id} 0 R')
        stream=b'BT /F1 11 Tf 48 785 Td 16 TL\n'+b'\n'.join(b'('+literal(s)+b') Tj T*' for s in page)+b'\nET'
        objs.append(f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents {stream_id} 0 R >>'.encode())
        objs.append(f'<< /Length {len(stream)} >>\nstream\n'.encode()+stream+b'\nendstream')
    objs[1]=f'<< /Type /Pages /Kids [{" ".join(kids)}] /Count {len(kids)} >>'.encode()
    out=b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; offsets=[0]
    for i,obj in enumerate(objs,1):
        offsets.append(len(out));out+=f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n'
    xref=len(out);out+=f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode()+b''.join(f'{x:010} 00000 n \n'.encode() for x in offsets[1:])+f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
    return out

def make_server(store,html_path,port=17846,allow_live=False):
    token=secrets.token_hex(32)
    accounts=roles.Accounts(store)
    cert=sri5.Certification(store,allow_live)
    if store.get(KEY)['value'] is None:store.put(KEY,jsonstr(roles.demo_seed()),0)
    for username,password in accounts.initial.items():print('ACCESO FICTICIO:',username,'/ contraseña:',password,flush=True)
    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            super().setup();self.connection.settimeout(20)
        def log_message(self,*args): pass
        def reply(self,body,status=200,mime='application/json; charset=utf-8',filename=None,cookie=None):
            if not isinstance(body,bytes):body=jsonstr(body).encode()
            self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(body)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('X-Frame-Options','DENY');self.send_header('Referrer-Policy','no-referrer');self.send_header('Cross-Origin-Resource-Policy','same-origin')
            if cookie is not None:self.send_header('Set-Cookie',cookie)
            if mime.startswith('text/html'):
                self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
            if filename:self.send_header('Content-Disposition',"attachment; filename*=UTF-8''"+quote(filename,safe=''))
            self.end_headers();self.wfile.write(body)
        def guard(self,post=False,protected=True):
            host=f'127.0.0.1:{self.server.server_port}'
            if self.headers.get('Host')!=host: raise PermissionError('Solo conexión local.')
            if protected and not secrets.compare_digest(self.headers.get('X-JIMPORT-Token',''),token):raise PermissionError('Sesión local inválida.')
            if post and (self.headers.get('Origin')!=f'http://{host}' or self.headers.get('Content-Type','').split(';')[0]!='application/json'):raise PermissionError('Origen no permitido.')
        def sid(self):
            c=SimpleCookie()
            try:c.load(self.headers.get('Cookie',''))
            except Exception:return ''
            return c['jimport_session'].value if 'jimport_session' in c else ''
        def user(self,*allowed):
            who=accounts.session(self.sid())
            if not who or (allowed and who['role'] not in allowed):raise PermissionError('Acceso no autorizado para este perfil.')
            return who
        def page(self,name):
            body=Path(html_path).with_name(name).read_text(encoding='utf-8').replace('__JIMPORT_LOCAL_TOKEN__',token,1)
            return self.reply(body.encode(),mime='text/html; charset=utf-8')
        def error(self,e):
            status=403 if isinstance(e,PermissionError) else 409 if isinstance(e,Conflict) else 400 if isinstance(e,(ValueError,KeyError,TypeError)) else 500
            self.reply({'error':str(e) if status!=500 else 'Error local de almacenamiento. Revisa la consola.'},status)
            if status==500:print(type(e).__name__,str(e))
        def do_GET(self):
            try:
                path=urlsplit(self.path)
                if path.path in ('/','/index.html'):
                    self.guard(protected=False)
                    who=accounts.session(self.sid())
                    return self.page('index.html' if who and who['role']=='admin' else 'portal.html')
                if path.path=='/checkout':
                    self.guard(protected=False);who=self.user('admin','vendedor');checkout.sale_for(store,who,parse_qs(path.query)['sale'][0]);return self.page('sri5.html')
                if path.path=='/sri':
                    self.guard(protected=False);self.user('admin');return self.page('sri5.html')
                if path.path=='/portal':
                    self.guard(protected=False);return self.page('portal.html')
                if path.path=='/health':
                    self.guard(protected=False)
                    return self.reply({'app':'JIMPORT_SQLITE_SRI_V531'})
                self.guard()
                if path.path=='/api/checkout':
                    who=self.user('admin','vendedor');return self.reply(checkout.view(store,cert,who,parse_qs(path.query)['sale'][0]))
                if re.fullmatch('/api/checkout/archive/[0-9]+',path.path):
                    who=self.user('admin','vendedor');job=int(path.path.split('/')[-1]);checkout.allowed_archive(store,who,job);return self.reply(cert.archive(job,simple_pdf),mime='application/zip',filename='JIMPORT-SRI-ENSAYO.zip')
                if path.path=='/api/who':return self.reply(self.user())
                if path.path=='/api/users':
                    self.user('admin');return self.reply(accounts.list_users())
                if path.path=='/api/product-photo':
                    self.user('admin','vendedor')
                    photo=store.product_photo(parse_qs(path.query)['product'][0])
                    return self.reply(photo[1],mime=photo[0]) if photo else self.reply({'error':'Sin foto'},404)
                if path.path=='/api/vendor/catalog':return self.reply(roles.catalog(store,self.user('vendedor')))
                if path.path in ('/api/reports','/api/reports/zip'):
                    self.user('admin','contador')
                    q=parse_qs(path.query);r=roles.report(store,q['start'][0],q['end'][0])
                    if path.path.endswith('/zip'):return self.reply(roles.report_zip(r),mime='application/zip',filename='JIMPORT-REPORTES-DEMO.zip')
                    return self.reply(r)
                if path.path=='/api/documents' or re.fullmatch('/api/documents/[a-f0-9]{32}',path.path):
                    who=self.user('admin','contador','vendedor');db=roles.snapshot(store)
                    own={i['id'] for i in db['invoices'] if who['role']!='vendedor' or any(s['id']==i.get('saleId') and s.get('seller')==who['name'] for s in db['sales'])}
                    available=[f for f in store.files() if f['kind']=='invoices' and f['record_key'] in own and f['name'] in ('borrador-interno.pdf','borrador-interno.xml')]
                    if path.path=='/api/documents':return self.reply(available)
                    f=next((f for f in available if f['id']==path.path.split('/')[-1]),None)
                    if not f:raise PermissionError('Documento no autorizado para este perfil.')
                    row=store.file(f['id']);return self.reply(row[2],mime=row[1],filename=row[0])
                self.user('admin')
                if path.path=='/api/sri5':return self.reply(cert.listing())
                if re.fullmatch('/api/sri5/archive/[0-9]+',path.path):return self.reply(cert.archive(int(path.path.split('/')[-1]),simple_pdf),mime='application/zip',filename='JIMPORT-SRI-ENSAYO.zip')
                if path.path=='/api/state':return self.reply(store.get(parse_qs(path.query)['key'][0]))
                if path.path=='/api/files':return self.reply(store.files())
                if path.path=='/api/stats':return self.reply(store.stats())
                if re.fullmatch('/api/files/[a-f0-9]{32}',path.path):
                    row=store.file(path.path.split('/')[-1])
                    return self.reply(row[2],mime=row[1],filename=row[0]) if row else self.reply({'error':'No encontrado'},404)
                if re.fullmatch('/api/history/[0-9]+',path.path):
                    rev=int(path.path.split('/')[-1]);value=store.history(rev)
                    return self.reply(value.encode(),mime='application/json',filename=f'JIMPORT-DEMO-REV-{rev}.json') if value else self.reply({'error':'No encontrado'},404)
                self.reply({'error':'No encontrado'},404)
            except Exception as e:self.error(e)
        def do_POST(self):
            try:
                self.guard(post=True)
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=MAX_BODY:raise ValueError('Solicitud demasiado grande o vacía.')
                data=json.loads(self.rfile.read(length))
                if self.path=='/api/login':
                    sid,role=accounts.authenticate(data['name'],data['password'])
                    return self.reply({'role':role},cookie='jimport_session='+sid+'; Path=/; HttpOnly; SameSite=Strict')
                if self.path=='/api/logout':
                    accounts.logout(self.sid());return self.reply({'ok':True},cookie='jimport_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')
                if self.path=='/api/users':
                    accounts.change(self.user('admin'),data);return self.reply({'ok':True})
                if self.path=='/api/aux':
                    roles.aux_add(store,self.user('admin'),data);return self.reply({'ok':True})
                if self.path=='/api/checkout/complete':
                    who=self.user('admin','vendedor');return self.reply(checkout.complete(store,cert,who,data['sale_id']))
                if self.path=='/api/vendor/customer':return self.reply(roles.vendor_customer(store,self.user('vendedor'),data))
                if self.path=='/api/vendor/sale':return self.reply(roles.vendor_sale(store,self.user('vendedor'),data))
                if self.path=='/api/vendor/draft':return self.reply(roles.vendor_draft(store,self.user('vendedor'),data))
                self.user('admin')
                if self.path=='/api/sri5/prepare':return self.reply(cert.prepare(data))
                if self.path=='/api/sri5/step':return self.reply(cert.step(data))
                if self.path=='/api/fiscal/inspect':
                    try:return self.reply(fiscal.inspect_p12(base64.b64decode(data['base64'],validate=True),data['password']))
                    except Exception:raise ValueError('No se pudo verificar el certificado. Revisa el archivo, contraseña y componente de firma.') from None
                if self.path=='/api/fiscal/sign-test':return self.reply(fiscal.signing_demo())
                if self.path=='/api/fiscal/soap-test':return self.reply(fiscal.simulate_sri())
                if self.path=='/api/state': return self.reply(store.put(data['key'],data.get('value'),data['expected']))
                if self.path=='/api/files':
                    store.upload(data['kind'],data['record_key'],data['name'],base64.b64decode(data['base64'],validate=True));return self.reply({'ok':True})
                if self.path=='/api/backup':return self.reply({'name':store.maybe_backup(force=True)})
                self.reply({'error':'No encontrado'},404)
            except Exception as e:self.error(e)
    httpd=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    httpd.accounts=accounts
    return httpd

def open_window(url):
    if os.name=='nt':
        for root in ('PROGRAMFILES(X86)','PROGRAMFILES','LOCALAPPDATA'):
            base=os.environ.get(root)
            if base:
                edge=Path(base)/'Microsoft/Edge/Application/msedge.exe'
                if edge.is_file():
                    profile=Path(os.environ['LOCALAPPDATA'])/'JIMPORT ERP DEMO'/'Perfil'
                    subprocess.Popen([str(edge),'--app='+url,'--user-data-dir='+str(profile),'--no-first-run'])
                    return
    webbrowser.open(url)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--data-dir',type=Path,default=Path(os.getenv('LOCALAPPDATA',str(Path.home())))/'JIMPORT ERP DEMO'/'DatosSRI_V5')
    parser.add_argument('--port',type=int,default=17846);parser.add_argument('--no-browser',action='store_true');parser.add_argument('--reset-admin-demo',action='store_true');parser.add_argument('--certificacion-sri',action='store_true');args=parser.parse_args()
    store=Store(args.data_dir)
    marker=store.root/'actualizacion-v531.ok'
    if args.reset_admin_demo or not marker.exists():
        import socket
        with socket.socket() as probe:
            probe.settimeout(1)
            if probe.connect_ex(('127.0.0.1',args.port))==0:
                raise SystemExit('Cierra el ERP y su consola antes de restablecer el acceso DEMO.')
        if store.get(KEY)['value'] is not None:store.maybe_backup(force=True)
        a=roles.Accounts(store);a.reset_admin()
        marker.write_text('Acceso inicial DEMO V5.3.1',encoding='utf-8')
        print('Acceso local DEMO: admin / contraseña: 12345 (no usar en producción).')
        for user,pw in a.initial.items():
            if user!='admin':print('ACCESO FICTICIO:',user,'/ contraseña:',pw,flush=True)
        if args.reset_admin_demo:return
    html=Path(__file__).with_name('index.html')
    url=f'http://127.0.0.1:{args.port}/'
    try:server=make_server(store,html,args.port,allow_live=args.certificacion_sri)
    except OSError:
        import urllib.request
        try:
            with urllib.request.urlopen(url+'health',timeout=2) as response:
                if json.load(response).get('app')=='JIMPORT_SQLITE_SRI_V531':
                    if not args.no_browser:open_window(url)
                    return
        except Exception: pass
        raise SystemExit('Puerto ocupado. Cierra la versión anterior de JIMPORT ERP y vuelve a iniciar.')
    print('JIMPORT ERP DEMO SQLite:',url,'\nBase:',store.path,'\nMantén esta ventana abierta. Ctrl+C para cerrar.')
    stop=threading.Event();threading.Thread(target=store.tick,args=(stop,),daemon=True).start()
    if not args.no_browser:threading.Timer(.3,open_window,args=(url,)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        stop.set();server.server_close();store.maybe_backup(force=store.changed)
if __name__=='__main__':main()
