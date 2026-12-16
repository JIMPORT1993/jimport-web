"""Certificación SRI únicamente. Generación, firma y transporte bloqueado por defecto."""
import base64, copy, hashlib, json, re, secrets, ssl, urllib.request
from datetime import datetime, timezone, timedelta
from decimal import Decimal, ROUND_HALF_UP
from sri_certificacion import valid_key, receipt_request, authorization_request, RECEIPT, AUTH
DS='http://www.w3.org/2000/09/xmldsig#'
X='http://uri.etsi.org/01903/v1.3.2#'
C14='http://www.w3.org/TR/2001/REC-xml-c14n-20010315'
SHA=DS+'sha1'
RSA=DS+'rsa-sha1'
ST='http://uri.etsi.org/01903#SignedProperties'
ENV='http://schemas.xmlsoap.org/soap/envelope/'
DEMO_RUC='0000000000000'
RATES={0:'0',12:'2',15:'4'} # choices for technical testing only, not fiscal advice
EC=timezone(timedelta(hours=-5))
def deps():
    try:
        from lxml import etree
        from cryptography import x509
        from cryptography.hazmat.primitives import hashes,serialization
        from cryptography.hazmat.primitives.asymmetric import rsa,padding
        from cryptography.hazmat.primitives.serialization import pkcs12
        return etree,x509,hashes,serialization,rsa,padding,pkcs12
    except ImportError:raise ValueError('Instala los componentes gratuitos con Preparar firma local.cmd.')
def xmlparse(data):
    etree,*_=deps()
    if not isinstance(data,bytes) or not 0<len(data)<=2_000_000:raise ValueError('XML vacío o demasiado grande.')
    try:text=data.decode('utf-8-sig')
    except UnicodeError:raise ValueError('Solo XML UTF-8.')
    if re.search(r'<!\s*(DOCTYPE|ENTITY)',text,re.I):raise ValueError('DTD y entidades no permitidos.')
    try:return etree.fromstring(data,parser=etree.XMLParser(resolve_entities=False,no_network=True,load_dtd=False,huge_tree=False,remove_blank_text=False))
    except etree.XMLSyntaxError:raise ValueError('XML inválido.') from None
def serialize(root):
    etree,*_=deps();return etree.tostring(root,encoding='UTF-8',xml_declaration=True)
def node(parent,name,value=None,**attrs):
    etree,*_=deps();n=etree.SubElement(parent,name,**attrs)
    if value is not None:n.text=str(value)
    return n
def q(ns,name):return '{'+ns+'}'+name
def c14(n):
    etree,*_=deps();return etree.tostring(n,method='c14n',exclusive=False,with_comments=False)
def b64(b):return base64.b64encode(b).decode('ascii')
def digest(b):return b64(hashlib.sha1(b).digest())
def money(c):return f'{Decimal(c)/100:.2f}'
def calc(c,r):return int((Decimal(c)*r/100).quantize(Decimal(1),rounding=ROUND_HALF_UP))
def number(v,patt,label):
    if not isinstance(v,str) or not re.fullmatch(patt,v):raise ValueError(label+' inválido.')
    return v
def required(v,label,maxlen=300):
    if not isinstance(v,str) or not v.strip() or len(v)>maxlen:raise ValueError(label+' inválido.')
    return v.strip()
def access_key(date,ruc,est,pto,seq,code):
    prefix=date.strftime('%d%m%Y')+'01'+number(ruc,r'\d{13}','RUC')+'1'+number(est,r'\d{3}','Establecimiento')+number(pto,r'\d{3}','Punto')+number(seq,r'\d{9}','Secuencial')+number(code,r'\d{8}','Código')+'1'
    n=11-sum(int(x)*(2+i%6) for i,x in enumerate(reversed(prefix)))%11
    return valid_key(prefix+str({11:0,10:1}.get(n,n)))
def demo_issuer():
    return dict(ruc=DEMO_RUC,razon='JIMPORT ENSAYO FICTICIO',matriz='DIRECCION FICTICIA',est='001',pto='001',contabilidad='NO')
def make_invoice(sale,issuer,seq,date=None):
    etree,*_=deps(); date=date or datetime.now(EC).date()
    rate=sale.get('vat');method=sale.get('method')
    if type(rate) is not int or rate not in RATES:raise ValueError('Ensayo admite únicamente porcentajes 0, 12 o 15. No determina la tarifa legal.')
    if method not in ('Efectivo','Transferencia'):raise ValueError('Ensayo fiscal admite efectivo o transferencia únicamente.')
    if not isinstance(sale.get('items'),list) or not 1<=len(sale['items'])<=100:raise ValueError('Venta sin detalle válido.')
    if issuer['contabilidad'] not in ('SI','NO'):raise ValueError('Indica obligación contable.')
    code=f'{secrets.randbelow(100000000):08d}'
    seq=f'{seq:09d}'
    key=access_key(date,issuer['ruc'],issuer['est'],issuer['pto'],seq,code)
    root=etree.Element('factura',id='comprobante',version='1.1.0')
    t=node(root,'infoTributaria')
    for k,v in [('ambiente','1'),('tipoEmision','1'),('razonSocial',required(issuer['razon'],'Razón social')),('nombreComercial','JIMPORT'),('ruc',issuer['ruc']),('claveAcceso',key),('codDoc','01'),('estab',issuer['est']),('ptoEmi',issuer['pto']),('secuencial',seq),('dirMatriz',required(issuer['matriz'],'Dirección matriz'))]:node(t,k,v)
    f=node(root,'infoFactura')
    items=[];base=tax=0
    for i in sale['items']:
        qty=i['qty'];price=i['price']
        if type(qty) is not int or type(price) is not int or not 1<=qty<=10000 or not 0<=price<=100000000:raise ValueError('Cantidad o precio inválido.')
        sub=qty*price;iva=calc(sub,rate);base+=sub;tax+=iva;items.append((i,qty,price,sub,iva))
    if (base,tax,base+tax)!=(sale.get('net'),sale.get('tax'),sale.get('total')):raise ValueError('Totales ERP no coinciden con redondeo por línea fiscal. Registra una venta de una sola línea o concilia los centavos antes de probar.')
    if base+tax>5000 and issuer['ruc']!=DEMO_RUC:raise ValueError('Para este ensayo de consumidor final usa una venta ficticia de hasta $50.')
    buyer=sale.get('customer_snapshot') or {};kind=buyer.get('doc_type');identified=issuer['ruc']==DEMO_RUC and kind in ('04','05','06') and str(buyer.get('doc','')).startswith('DEMO-');buyer_name=required(buyer.get('name'),'Nombre comprador') if identified else 'CONSUMIDOR FINAL';buyer_doc=buyer['doc'][5:] if identified else '9999999999999';buyer_type=kind if identified else '07'
    if identified:
        number(buyer_doc,{'04':r'\d{13}','05':r'\d{10}','06':r'[A-Za-z0-9]{1,15}'}[kind],'Identificación ficticia')
    for k,v in [('fechaEmision',date.strftime('%d/%m/%Y')),('dirEstablecimiento',required(issuer.get('direccion',issuer['matriz']),'Dirección establecimiento')),('obligadoContabilidad',issuer['contabilidad']),('tipoIdentificacionComprador',buyer_type),('razonSocialComprador',buyer_name),('identificacionComprador',buyer_doc)]:node(f,k,v)
    if identified and buyer.get('address'):node(f,'direccionComprador',required(buyer['address'],'Dirección comprador'))
    node(f,'totalSinImpuestos',money(base));node(f,'totalDescuento','0.00')
    imp=node(node(f,'totalConImpuestos'),'totalImpuesto')
    for k,v in [('codigo','2'),('codigoPorcentaje',RATES[rate]),('baseImponible',money(base)),('valor',money(tax))]:node(imp,k,v)
    for k,v in [('propina','0.00'),('importeTotal',money(base+tax)),('moneda','DOLAR')]:node(f,k,v)
    pay=node(node(f,'pagos'),'pago');node(pay,'formaPago','01' if method=='Efectivo' else '20');node(pay,'total',money(base+tax))
    details=node(root,'detalles')
    for i,qty,price,sub,iva in items:
        d=node(details,'detalle')
        for k,v in [('codigoPrincipal',required(i['sku'],'SKU',25)),('descripcion',required(i['name'],'Descripción')),('cantidad',f'{qty}.00'),('precioUnitario',money(price)),('descuento','0.00'),('precioTotalSinImpuesto',money(sub))]:node(d,k,v)
        x=node(node(d,'impuestos'),'impuesto')
        for k,v in [('codigo','2'),('codigoPorcentaje',RATES[rate]),('tarifa',f'{rate}.00'),('baseImponible',money(sub)),('valor',money(iva))]:node(x,k,v)
    additional=node(root,'infoAdicional');node(additional,'campoAdicional','CERTIFICACION SIN VALIDEZ TRIBUTARIA',nombre='Ambiente')
    if identified:
        for field,label in [('email','Correo'),('phone','Telefono')]:
            if buyer.get(field):node(additional,'campoAdicional',required(buyer[field],label),nombre=label)
    return serialize(root),key
def schema_check(xml,xsd):
    etree,*_=deps();x=xmlparse(xsd)
    if x.tag!=q('http://www.w3.org/2001/XMLSchema','schema'):raise ValueError('Selecciona el XSD oficial de factura 1.1.0.')
    # No filesystem or network imports from untrusted schema.
    if x.xpath('//*[local-name()="include" or local-name()="import" or local-name()="redefine"]'):raise ValueError('El XSD tiene dependencias. Esta versión solo admite el esquema autónomo.')
    try:
        schema=etree.XMLSchema(x);schema.assertValid(xmlparse(xml))
    except (etree.XMLSchemaError,etree.DocumentInvalid) as e:raise ValueError('XSD rechazó el comprobante: '+str(e)[:250]) from None
    return hashlib.sha256(xsd).hexdigest()
def mock_cert():
    _,x509,hashes,serialization,rsa,_,_=deps()
    k=rsa.generate_private_key(public_exponent=65537,key_size=2048)
    name=x509.Name([x509.NameAttribute(x509.oid.NameOID.COMMON_NAME,'JIMPORT DEMO FICTICIO')]);now=datetime.now(timezone.utc)
    cert=x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(k.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-timedelta(days=1)).not_valid_after(now+timedelta(days=1)).sign(k,hashes.SHA256())
    return k,cert
def load_p12(raw,pw):
    _,_,_,_,rsa,_,pkcs12=deps()
    if not isinstance(pw,str) or len(pw)>512 or not 0<len(raw)<=2000000:raise ValueError('Certificado inválido.')
    try:k,c,_chain=pkcs12.load_key_and_certificates(raw,pw.encode())
    except Exception:raise ValueError('Certificado o contraseña incorrectos.') from None
    if not isinstance(k,rsa.RSAPrivateKey) or k.key_size<2048 or not c:raise ValueError('Se requiere certificado RSA válido de 2048 bits o más.')
    now=datetime.now(timezone.utc)
    if not c.not_valid_before_utc<=now<=c.not_valid_after_utc:raise ValueError('Certificado fuera de vigencia.')
    return k,c
def sign_xml(xml,k,cert):
    etree,_,hashes,serialization,rsa,padding,_=deps();root=xmlparse(xml)
    if root.tag!='factura' or root.get('id')!='comprobante' or root.findtext('infoTributaria/ambiente')!='1' or root.find(q(DS,'Signature')) is not None:raise ValueError('Solo comprobantes nuevos de certificación.')
    sid='SIG-'+secrets.token_hex(8);kid=sid+'-KEY';pid=sid+'-PROPS';rid=sid+'-REF'
    sig=etree.SubElement(root,q(DS,'Signature'),nsmap={'ds':DS,'etsi':X},Id=sid)
    si=node(sig,q(DS,'SignedInfo'));node(si,q(DS,'CanonicalizationMethod'),Algorithm=C14);node(si,q(DS,'SignatureMethod'),Algorithm=RSA)
    refs=[]
    for target,attrs in [(pid,{'Type':ST}),(kid,{}),('comprobante',{'Id':rid})]:
        r=node(si,q(DS,'Reference'),URI='#'+target,**attrs)
        if target=='comprobante':node(node(r,q(DS,'Transforms')),q(DS,'Transform'),Algorithm=DS+'enveloped-signature')
        node(r,q(DS,'DigestMethod'),Algorithm=SHA);refs.append(node(r,q(DS,'DigestValue')))
    sv=node(sig,q(DS,'SignatureValue'))
    ki=node(sig,q(DS,'KeyInfo'),Id=kid);der=cert.public_bytes(serialization.Encoding.DER)
    node(node(ki,q(DS,'X509Data')),q(DS,'X509Certificate'),b64(der))
    kv=node(node(ki,q(DS,'KeyValue')),q(DS,'RSAKeyValue'));pub=k.public_key().public_numbers()
    for tag,v in [('Modulus',pub.n),('Exponent',pub.e)]:node(kv,q(DS,tag),b64(v.to_bytes((v.bit_length()+7)//8,'big')))
    obj=node(sig,q(DS,'Object'));qp=node(obj,q(X,'QualifyingProperties'),Target='#'+sid);sp=node(qp,q(X,'SignedProperties'),Id=pid)
    ssp=node(sp,q(X,'SignedSignatureProperties'));node(ssp,q(X,'SigningTime'),datetime.now(EC).isoformat(timespec='seconds'))
    sc=node(node(ssp,q(X,'SigningCertificate')),q(X,'Cert'));cd=node(sc,q(X,'CertDigest'));node(cd,q(DS,'DigestMethod'),Algorithm=SHA);node(cd,q(DS,'DigestValue'),digest(der))
    iss=node(sc,q(X,'IssuerSerial'));node(iss,q(DS,'X509IssuerName'),cert.issuer.rfc4514_string());node(iss,q(DS,'X509SerialNumber'),cert.serial_number)
    fmt=node(node(sp,q(X,'SignedDataObjectProperties')),q(X,'DataObjectFormat'),ObjectReference='#'+rid);node(fmt,q(X,'Description'),'contenido comprobante');node(fmt,q(X,'MimeType'),'text/xml')
    refs[0].text=digest(c14(sp));refs[1].text=digest(c14(ki));unsigned=copy.deepcopy(root);unsigned.remove(unsigned.find(q(DS,'Signature')));refs[2].text=digest(c14(unsigned))
    sv.text=b64(k.sign(c14(si),padding.PKCS1v15(),hashes.SHA1()))
    raw=serialize(root);verify(raw);return raw
def verify(raw):
    etree,x509,hashes,serialization,rsa,padding,_=deps();root=xmlparse(raw)
    if root.tag!='factura' or root.get('id')!='comprobante' or root.findtext('infoTributaria/ambiente')!='1':raise ValueError('Ambiente inválido.')
    key=valid_key(root.findtext('infoTributaria/claveAcceso'))
    sigs=root.findall(q(DS,'Signature'))
    if len(sigs)!=1:raise ValueError('Firma única requerida.')
    sig=sigs[0];si=sig.find(q(DS,'SignedInfo'));ki=sig.find(q(DS,'KeyInfo'));sp=sig.find('.//'+q(X,'SignedProperties'))
    if si is None or ki is None or sp is None:raise ValueError('Firma incompleta.')
    ref=si.findall(q(DS,'Reference'));ids={n.get('Id') or n.get('id') for n in root.iter() if n.get('Id') or n.get('id')}
    id_count=sum(1 for n in root.iter() if n.get('Id') or n.get('id'))
    if len(ids)!=id_count or len(ref)!=3 or [r.get('URI') for r in ref]!=['#'+sp.get('Id'),'#'+ki.get('Id'),'#comprobante']:raise ValueError('Referencias inválidas.')
    if si.find(q(DS,'SignatureMethod')).get('Algorithm')!=RSA or si.find(q(DS,'CanonicalizationMethod')).get('Algorithm')!=C14:raise ValueError('Algoritmo no esperado.')
    unsigned=copy.deepcopy(root);unsigned.remove(unsigned.find(q(DS,'Signature')))
    for r,target in zip(ref,[sp,ki,unsigned]):
        if r.find(q(DS,'DigestMethod')).get('Algorithm')!=SHA or r.findtext(q(DS,'DigestValue'))!=digest(c14(target)):raise ValueError('Integridad XML no válida.')
    der=base64.b64decode(ki.findtext('.//'+q(DS,'X509Certificate')),validate=True);cert=x509.load_der_x509_certificate(der)
    if sp.findtext('.//'+q(X,'CertDigest')+'/'+q(DS,'DigestValue'))!=digest(der):raise ValueError('Huella de certificado inválida.')
    try:cert.public_key().verify(base64.b64decode(sig.findtext(q(DS,'SignatureValue')),validate=True),c14(si),padding.PKCS1v15(),hashes.SHA1())
    except Exception:raise ValueError('Firma criptográfica inválida.') from None
    return key
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k):raise ValueError('Redirección bloqueada.')
def post_cert(url,body):
    if url not in (RECEIPT,AUTH):raise ValueError('Solo endpoint fijo celcer de certificación.')
    opener=urllib.request.build_opener(NoRedirect(),urllib.request.HTTPSHandler(context=ssl.create_default_context()))
    req=urllib.request.Request(url,data=body,headers={'Content-Type':'text/xml; charset=utf-8','SOAPAction':'""'},method='POST')
    with opener.open(req,timeout=15) as r:raw=r.read(2000001)
    xmlparse(raw);return raw
def reply_state(raw,phase,key,signed=None):
    root=xmlparse(raw)
    if root.tag!=q(ENV,'Envelope'):raise ValueError('Respuesta SOAP inválida.')
    def tags(name):return root.xpath('//*[local-name()=$n]',n=name)
    msgs=[' '.join(filter(None,[(n.text or '').strip() for n in tags(k)]))[:400] for k in ('identificador','mensaje','informacionAdicional')]
    if phase=='receipt':
        v=[n.text for n in tags('estado')]
        if len(v)!=1 or v[0] not in ('RECIBIDA','DEVUELTA'):raise ValueError('Estado de recepción no reconocido.')
        return v[0],'; '.join(filter(None,msgs))
    keys=[n.text for n in tags('claveAccesoConsultada')]
    if keys!=[key]:raise ValueError('Respuesta no corresponde a la clave consultada.')
    auth=tags('autorizacion')
    if not auth:return 'PENDIENTE','No consta autorización todavía.'
    for a in auth:
        def val(name):
            z=a.xpath('./*[local-name()=$n]',n=name);return z[0].text if len(z)==1 else None
        status=val('estado')
        if status=='AUTORIZADO':
            if val('numeroAutorizacion')!=key or val('ambiente') not in ('PRUEBAS','CERTIFICACION','1'):raise ValueError('Autorización fuera del ambiente o clave esperada.')
            embedded=val('comprobante')
            if not embedded or signed is None or c14(xmlparse(embedded.encode()))!=c14(xmlparse(signed)):raise ValueError('Comprobante devuelto no coincide con el firmado.')
            return 'AUTORIZADO_CERTIFICACION',val('fechaAutorizacion') or ''
        if status=='NO AUTORIZADO':return 'NO_AUTORIZADO','; '.join(filter(None,msgs))
    return 'PENDIENTE','Respuesta sin autorización definitiva.'
def mock_response(phase,key,signed,outcome):
    etree,*_=deps();en=etree.Element(q(ENV,'Envelope'),nsmap={'soap':ENV});body=node(en,q(ENV,'Body'));result=node(body,'respuesta')
    if phase=='receipt':node(result,'estado','DEVUELTA' if outcome=='devuelta' else 'RECIBIDA')
    else:
        node(result,'claveAccesoConsultada',key);box=node(result,'autorizaciones')
        if outcome!='pendiente':
            a=node(box,'autorizacion');node(a,'estado','NO AUTORIZADO' if outcome=='rechazada' else 'AUTORIZADO');node(a,'numeroAutorizacion',key);node(a,'ambiente','PRUEBAS');node(a,'fechaAutorizacion',datetime.now(EC).isoformat());node(a,'comprobante',signed.decode())
    return serialize(en)

class Certification:
    def __init__(self,store,allow_live=False):
        self.store=store;self.allow_live=allow_live
        with store.lock,store.connect() as c:
            c.executescript("""CREATE TABLE IF NOT EXISTS sri5_jobs(
                id INTEGER PRIMARY KEY AUTOINCREMENT,sale_id TEXT NOT NULL,ref TEXT NOT NULL,mode TEXT NOT NULL,
                access_key TEXT NOT NULL UNIQUE,series TEXT NOT NULL,seq INTEGER NOT NULL,
                status TEXT NOT NULL,created TEXT NOT NULL,unsigned BLOB NOT NULL,signed BLOB NOT NULL,
                schema_hash TEXT NOT NULL,detail TEXT NOT NULL,
                UNIQUE(mode,sale_id),UNIQUE(mode,series,seq));
                CREATE TABLE IF NOT EXISTS sri5_attempts(id INTEGER PRIMARY KEY AUTOINCREMENT,job INTEGER NOT NULL,
                phase TEXT NOT NULL,created TEXT NOT NULL,result TEXT NOT NULL,raw BLOB,
                FOREIGN KEY(job) REFERENCES sri5_jobs(id));""")
    def listing(self):
        import roles
        db=roles.snapshot(self.store)
        with self.store.connect() as c:
            data=c.execute('SELECT id,ref,mode,access_key,status,created,schema_hash,detail FROM sri5_jobs ORDER BY id DESC').fetchall()
        return {'live':self.allow_live,'sales':[{k:s.get(k) for k in ('id','ref','total','method','vat')} for s in db['sales']],
                'jobs':[dict(zip(('id','ref','mode','key','status','created','schema_hash','detail'),r)) for r in data]}
    def prepare(self,data):
        import roles
        mode=data.get('mode')
        if mode not in ('SIMULACION','CERTIFICACION'):raise ValueError('Modo inválido.')
        if mode=='CERTIFICACION' and not self.allow_live:raise PermissionError('Abre el modo certificación explícito desde Windows.')
        with self.store.lock:
            db=roles.snapshot(self.store)
            s=next((s for s in db['sales'] if s['id']==data.get('sale_id')),None)
            if not s:raise ValueError('Registra primero una venta ficticia.')
            with self.store.connect() as c:
                if c.execute('SELECT 1 FROM sri5_jobs WHERE mode=? AND sale_id=?',(mode,s['id'])).fetchone():raise ValueError('Esta venta ya tiene un comprobante en este modo. Usa el registro existente.')
                if mode=='SIMULACION':
                    issuer=demo_issuer();seq=c.execute("SELECT COALESCE(MAX(seq),0)+1 FROM sri5_jobs WHERE mode='SIMULACION'").fetchone()[0]
                    raw,key=make_invoice(s,issuer,seq);k,cert=mock_cert();schema_hash=''
                else:
                    if data.get('confirm')!='PREPARAR CERTIFICACION':raise PermissionError('Confirma únicamente certificación.')
                    issuer=data['issuer'];ruc=number(issuer['ruc'],r'\d{13}','RUC')
                    if ruc==DEMO_RUC or not ruc.endswith('001'):raise ValueError('RUC real del titular requerido solo en certificación.')
                    seq=int(number(data['sequence'],r'\d{1,9}','Secuencial'))
                    if seq<1:raise ValueError('Secuencial debe ser positivo.')
                    if (s.get('customer_snapshot') or {}).get('doc_type') in ('04','05','06'):raise ValueError('Certificación externa solo consumidor final; los clientes identificados se prueban localmente.')
                    raw,key=make_invoice(s,issuer,seq)
                    xsd=base64.b64decode(data['xsd'],validate=True);schema_hash=schema_check(raw,xsd)
                    k,cert=load_p12(base64.b64decode(data['p12'],validate=True),data['password'])
                    if cert.issuer==cert.subject:raise ValueError('No se permite certificado autoemitido en certificación real.')
                signed=sign_xml(raw,k,cert)
                # Store document and public cert inside signature only; never store password or private key.
                cur=c.execute('INSERT INTO sri5_jobs(sale_id,ref,mode,access_key,series,seq,status,created,unsigned,signed,schema_hash,detail) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
                  (s['id'],s['ref'],mode,key,issuer['ruc']+issuer['est']+issuer['pto'],seq,'PREPARADO',datetime.now(EC).isoformat(),raw,signed,schema_hash,'Firma e integridad verificadas localmente. '+('XSD aportado validado.' if schema_hash else 'Sin XSD oficial; simulación ficticia.')))
                job=cur.lastrowid
            self.store.changed=True
            return {'id':job,'key':key,'status':'PREPARADO','mode':mode}
    def step(self,data):
        job=data.get('id');phase=data.get('phase')
        if type(job) is not int or phase not in ('receipt','auth'):raise ValueError('Operación inválida.')
        with self.store.lock:
            with self.store.connect() as c:
                row=c.execute('SELECT mode,access_key,status,signed,schema_hash FROM sri5_jobs WHERE id=?',(job,)).fetchone()
                if not row:raise ValueError('No existe comprobante.')
                mode,key,status,signed,sh=row
                if phase=='receipt' and status!='PREPARADO':raise ValueError('Ya existe un intento de recepción. Consulta el estado; no reenvíes.')
                if phase=='auth' and status not in ('RECIBIDA','PENDIENTE','ENVIO_INCIERTO','EN_ENVIO','SIMULADO_RECIBIDA','SIMULADO_PENDIENTE','SIMULADO_ENVIO_INCIERTO'):raise ValueError('No corresponde consultar autorización en este estado.')
                if mode=='CERTIFICACION':
                    if not self.allow_live or data.get('confirm')!='SOLO CERTIFICACION':raise PermissionError('Confirma el envío al ambiente de pruebas.')
                    if not sh or xmlparse(signed).findtext('infoTributaria/ruc')==DEMO_RUC:raise ValueError('Se bloqueó una factura ficticia.')
                if verify(signed)!=key:raise ValueError('Firma o clave alterada.')
                if phase=='receipt':c.execute("UPDATE sri5_jobs SET status='EN_ENVIO' WHERE id=?",(job,))
            raw=None
            try:
                body=receipt_request(signed) if phase=='receipt' else authorization_request(key)
                if mode=='SIMULACION':
                    outcome=data.get('outcome','ok')
                    if outcome not in ('ok','devuelta','pendiente','rechazada'):raise ValueError('Escenario inválido.')
                    raw=mock_response(phase,key,signed,outcome)
                else:raw=post_cert(RECEIPT if phase=='receipt' else AUTH,body)
                result,detail=reply_state(raw,phase,key,signed)
            except Exception as e:
                result='ENVIO_INCIERTO' if phase=='receipt' else 'PENDIENTE';detail='No se confirmó el estado. Consulta antes de intentar otra operación. '+str(e)[:200]
            if mode=='SIMULACION':result='SIMULADO_'+result
            with self.store.connect() as c:
                c.execute('UPDATE sri5_jobs SET status=?,detail=? WHERE id=?',(result,detail,job));c.execute('INSERT INTO sri5_attempts(job,phase,created,result,raw) VALUES(?,?,?,?,?)',(job,phase,datetime.now(EC).isoformat(),result,raw))
            self.store.changed=True
            return {'status':result,'detail':detail}
    def archive(self,job,pdf):
        import io,zipfile
        with self.store.connect() as c:
            row=c.execute('SELECT ref,mode,access_key,status,created,unsigned,signed,schema_hash,detail FROM sri5_jobs WHERE id=?',(job,)).fetchone()
            if not row:raise ValueError('No existe comprobante.')
            attempts=c.execute('SELECT id,phase,result,created,raw FROM sri5_attempts WHERE job=? ORDER BY id',(job,)).fetchall()
        ref,mode,key,status,created,unsigned,signed,sh,detail=row
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('factura-sin-firma.xml',unsigned);z.writestr('factura-firmada.xml',signed)
            z.writestr('recepcion-solicitud.xml',receipt_request(signed));z.writestr('autorizacion-solicitud.xml',authorization_request(key))
            for i,phase,result,created_attempt,raw in attempts:
                if raw:z.writestr(f'{i}-{phase}-respuesta.xml',raw)
            z.writestr('historial.json',json.dumps([dict(id=i,phase=p,result=r,created=t) for i,p,r,t,_ in attempts],indent=2))
            doc=xmlparse(unsigned);info=doc.find('infoFactura')
            lines=['JIMPORT ERP - '+mode,'SIN VALIDEZ TRIBUTARIA - NO ES RIDE OFICIAL','Venta: '+ref,'Estado: '+status,'Clave: '+key,'Fecha: '+created,'Comprador: '+(info.findtext('razonSocialComprador') or ''),'Identificación: '+(info.findtext('identificacionComprador') or ''),'Dirección: '+(info.findtext('direccionComprador') or '')]
            for field in doc.findall('infoAdicional/campoAdicional'):
                if field.get('nombre') in ('Correo','Telefono'):lines.append(field.get('nombre')+': '+(field.text or ''))
            for item in doc.findall('detalles/detalle'):
                lines.append((item.findtext('cantidad') or '')+' x '+(item.findtext('descripcion') or '')+'  $'+(item.findtext('precioTotalSinImpuesto') or ''))
            lines.extend(['Base: $'+(info.findtext('totalSinImpuestos') or ''),'Total: $'+(info.findtext('importeTotal') or ''),'Detalle: '+detail,'XSD SHA256: '+(sh or 'NO VALIDADO')])
            z.writestr('resumen-pruebas.pdf',pdf(lines))
            z.writestr('LEEME.txt','SIN VALIDEZ TRIBUTARIA. '+mode+'\nNo es RIDE oficial. La firma se verificó localmente, no implica autorización fiscal.\nEl PDF es un resumen de pruebas. Estado: '+status+'\n'+detail)
        return buf.getvalue()
