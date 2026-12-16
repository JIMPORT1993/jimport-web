import tempfile,threading,contextlib,io,re,urllib.request,urllib.error,json,base64
from pathlib import Path
from http.cookiejar import CookieJar
from server import Store,make_server
import roles,sri5,checkout
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pX0AAAAASUVORK5CYII=')
with tempfile.TemporaryDirectory() as tmp:
    store=Store(tmp)
    with contextlib.redirect_stdout(io.StringIO()): h=make_server(store,Path(__file__).with_name('index.html'),0)
    threading.Thread(target=h.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{h.server_port}'
    class Client:
        def __init__(self,name):
            self.op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
            html=self.op.open(url+'/').read()
            self.token=re.search(rb"const token='([a-f0-9]{64})'",html).group(1).decode()
            assert self.req('/api/login',dict(name=name,password=h.accounts.initial[name]))[0]==200
        def req(self,path,data=None):
            headers={'X-JIMPORT-Token':self.token}
            if data is not None:headers.update({'Origin':url,'Content-Type':'application/json'})
            try:
                with self.op.open(urllib.request.Request(url+path,headers=headers,data=json.dumps(data).encode() if data is not None else None),timeout=10) as r:return r.status,r.read(),r.headers['Content-Type']
            except urllib.error.HTTPError as e:return e.code,e.read(),e.headers['Content-Type']
    try:
        a=Client('admin');v=Client('vendedor');c=Client('contador')
        path='/api/product-photo?product=p1'
        assert a.req(path)[0]==404
        assert a.req('/api/files',dict(kind='products',record_key='p1',name='referencia.png',base64=base64.b64encode(PNG).decode()))[0]==200
        for user in (a,v):assert user.req(path)==(200,PNG,'image/png')
        assert c.req(path)[0]==403
        assert v.req('/api/files')[0]==403
        assert v.req('/api/product-photo?product=p2')[0]==404
        assert v.req('/api/product-photo?product=c1')[0]==404
        assert a.req('/api/files',dict(kind='products',record_key='p2',name='archivo.pdf',base64=base64.b64encode(b'%PDF-1.4').decode()))[0]==200
        assert v.req('/api/product-photo?product=p2')[0]==404
        r=v.req('/api/vendor/sale',dict(person='c1',items=[dict(product='p1',qty=1)],vat=15,method='Efectivo'))
        assert r[0]==200,r
        sid=json.loads(r[1])['id'];r=v.req('/api/checkout/complete',dict(sale_id=sid));assert r[0]==200,r
        view=json.loads(v.req('/api/checkout?sale='+sid)[1])
        assert not any('photo' in k or 'image' in k for k in view['summary']['items'][0])
        import zipfile
        with zipfile.ZipFile(io.BytesIO(v.req('/api/checkout/archive/'+str(json.loads(r[1])['id']))[1])) as z:
            assert not any(n.endswith(('.jpg','.png','.webp')) for n in z.namelist())
            assert b'referencia.png' not in z.read('factura-firmada.xml')
    finally:h.shutdown();h.server_close()
print('PASS: admin/vendor product photo, accountant denied, no PDF or other attachments exposed, no photos in signed XML/archive')
