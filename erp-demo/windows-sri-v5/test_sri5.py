import contextlib,io,json,re,tempfile,threading,urllib.request,urllib.error,zipfile
from http.cookiejar import CookieJar
from pathlib import Path
from server import Store,make_server,KEY
import sri5,roles
from unittest.mock import patch
from datetime import datetime,timezone,timedelta
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12

sale=dict(vat=15,method='Efectivo',items=[dict(sku='DEMO',name='Producto ficticio',qty=1,price=1000)],net=1000,tax=150,total=1150)
xml,key=sri5.make_invoice(sale,sri5.demo_issuer(),1);private,cert=sri5.mock_cert();signed=sri5.sign_xml(xml,private,cert)
assert sri5.verify(signed)==key and len(key)==49 and key[23]=='1'
try:sri5.verify(signed.replace(b'Producto ficticio',b'Producto alterado'));raise AssertionError('tampering accepted')
except ValueError:pass
try:sri5.verify(signed.replace(b'<ambiente>1</ambiente>',b'<ambiente>2</ambiente>'));raise AssertionError('production accepted')
except ValueError:pass
try:sri5.post_cert('https://production.invalid/',b'x');raise AssertionError('production URL allowed')
except ValueError:pass
# Synthetic XSD only to exercise validation, NOT the official SRI XSD.
fixture=b'''<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"><xs:element name="factura"><xs:complexType><xs:sequence><xs:any minOccurs="1" maxOccurs="unbounded" processContents="skip"/></xs:sequence><xs:anyAttribute processContents="skip"/></xs:complexType></xs:element></xs:schema>'''
assert sri5.schema_check(xml,fixture)
try:sri5.schema_check(b'<wrong/>',fixture);raise AssertionError('wrong root accepted')
except ValueError:pass
for result,phase,status in [('ok','receipt','RECIBIDA'),('devuelta','receipt','DEVUELTA'),('pendiente','auth','PENDIENTE'),('rechazada','auth','NO_AUTORIZADO'),('ok','auth','AUTORIZADO_CERTIFICACION')]:
    assert sri5.reply_state(sri5.mock_response(phase,key,signed,result),phase,key,signed)[0]==status
with tempfile.TemporaryDirectory() as t:
    store=Store(t)
    with contextlib.redirect_stdout(io.StringIO()):h=make_server(store,Path(__file__).with_name('index.html'),0)
    th=threading.Thread(target=h.serve_forever,daemon=True);th.start();url=f'http://127.0.0.1:{h.server_port}'
    class C:
        def __init__(self,n):
            self.op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
            html=self.op.open(url+'/').read();self.token=re.search(rb"const token='([a-f0-9]{64})'",html).group(1).decode()
            assert self.req('/api/login',dict(name=n,password=h.accounts.initial[n]))[0]==200
        def req(self,path,data=None):
            headers={'X-JIMPORT-Token':self.token}
            if data is not None:headers.update({'Origin':url,'Content-Type':'application/json'})
            try:
                with self.op.open(urllib.request.Request(url+path,headers=headers,data=json.dumps(data).encode() if data is not None else None),timeout=10) as r:return r.status,r.read()
            except urllib.error.HTTPError as e:return e.code,e.read()
    try:
        a=C('admin');v=C('vendedor');c=C('contador')
        for client in (v,c):
            assert client.req('/api/sri5')[0]==403
            assert client.req('/api/sri5/prepare',{})[0]==403
        assert a.req('/sri')[0]==200
        rc,b=v.req('/api/vendor/sale',dict(items=[dict(product='p1',qty=1)],person='c1',vat=15,method='Efectivo'));assert rc==200,b
        s=json.loads(b);before=store.get(KEY)['value']
        assert a.req('/api/sri5/prepare',dict(mode='CERTIFICACION',sale_id=s['id']))[0]==403
        with patch('sri5.post_cert',side_effect=AssertionError('No network in simulation')):
            rc,b=a.req('/api/sri5/prepare',dict(mode='SIMULACION',sale_id=s['id']));assert rc==200,b
            j=json.loads(b);id=j['id']
            assert a.req('/api/sri5/prepare',dict(mode='SIMULACION',sale_id=s['id']))[0]==400
            assert a.req('/api/sri5/step',dict(id=id,phase='auth'))[0]==400
            assert json.loads(a.req('/api/sri5/step',dict(id=id,phase='receipt'))[1])['status']=='SIMULADO_RECIBIDA'
            assert a.req('/api/sri5/step',dict(id=id,phase='receipt'))[0]==400
            assert json.loads(a.req('/api/sri5/step',dict(id=id,phase='auth',outcome='pendiente'))[1])['status']=='SIMULADO_PENDIENTE'
            assert json.loads(a.req('/api/sri5/step',dict(id=id,phase='auth'))[1])['status']=='SIMULADO_AUTORIZADO_CERTIFICACION'
            rc,b=a.req('/api/sri5/archive/'+str(id));assert rc==200
            with zipfile.ZipFile(io.BytesIO(b)) as z:
                assert z.testzip() is None and 'factura-firmada.xml' in z.namelist()
                assert sri5.verify(z.read('factura-firmada.xml'))==j['key']
                assert b'NO ES RIDE OFICIAL' in z.read('resumen-pruebas.pdf')
        assert store.get(KEY)['value']==before
        assert json.loads(a.req('/api/sri5')[1])['jobs'][0]['status']=='SIMULADO_AUTORIZADO_CERTIFICACION'
        # Test real path using fixture schema, generated CA-issued certificate and fake transport;
        # no taxpayer identity or real certificate is used or transmitted.
        live=sri5.Certification(store,True)
        ca=rsa.generate_private_key(public_exponent=65537,key_size=2048);leaf=rsa.generate_private_key(public_exponent=65537,key_size=2048)
        cn=x509.Name([x509.NameAttribute(x509.oid.NameOID.COMMON_NAME,'CA FICTICIA')]);ln=x509.Name([x509.NameAttribute(x509.oid.NameOID.COMMON_NAME,'CERT FICTICIO')]);now=datetime.now(timezone.utc)
        leafcert=x509.CertificateBuilder().subject_name(ln).issuer_name(cn).public_key(leaf.public_key()).serial_number(123).not_valid_before(now-timedelta(days=1)).not_valid_after(now+timedelta(days=1)).sign(ca,hashes.SHA256())
        blob=pkcs12.serialize_key_and_certificates(b'demo',leaf,leafcert,None,serialization.BestAvailableEncryption(b'fake-password'))
        issuer=sri5.demo_issuer()|{'ruc':'0000000001001'}
        j2=live.prepare(dict(mode='CERTIFICACION',sale_id=s['id'],issuer=issuer,sequence='1',confirm='PREPARAR CERTIFICACION',xsd=sri5.b64(fixture),p12=sri5.b64(blob),password='fake-password'))
        with store.connect() as conn:rawsig=conn.execute('SELECT signed FROM sri5_jobs WHERE id=?',(j2['id'],)).fetchone()[0]
        # Block without explicit phrase, then fake transport and inspect the exact cert URLs.
        try:live.step(dict(id=j2['id'],phase='receipt'));raise AssertionError('no confirmation accepted')
        except PermissionError:pass
        def transport(endpoint,body):
            assert endpoint in (sri5.RECEIPT,sri5.AUTH) and endpoint.startswith('https://celcer.sri.gob.ec/')
            return sri5.mock_response('receipt' if endpoint==sri5.RECEIPT else 'auth',j2['key'],rawsig,'ok')
        with patch('sri5.post_cert',side_effect=transport):
            assert live.step(dict(id=j2['id'],phase='receipt',confirm='SOLO CERTIFICACION'))['status']=='RECIBIDA'
            assert live.step(dict(id=j2['id'],phase='auth',confirm='SOLO CERTIFICACION'))['status']=='AUTORIZADO_CERTIFICACION'
        assert store.get(KEY)['value']==before
        with store.connect() as conn:
            sql=' '.join(str(row) for row in conn.execute('SELECT * FROM sri5_jobs'))
            assert 'fake-password' not in sql
    finally:h.shutdown();h.server_close()
print('PASS: XML and XAdES-style signature integrity, tamper/production rejected, synthetic schema validation, SOAP state scenarios, RBAC, duplicate block, archive PDF/XML, no double stock transaction, explicit certification gate with mocked transport.')
