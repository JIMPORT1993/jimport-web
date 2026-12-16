import contextlib,io,json,re,tempfile,threading,urllib.request,urllib.error,zipfile,uuid
from http.cookiejar import CookieJar
from pathlib import Path
from server import Store,make_server,KEY
from unittest.mock import patch

with tempfile.TemporaryDirectory() as t:
    store=Store(t)
    with contextlib.redirect_stdout(io.StringIO()):
        h=make_server(store,Path(__file__).with_name('index.html'),0)
    threading.Thread(target=h.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{h.server_port}'
    class C:
        def __init__(self,n,pw=None):
            self.op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
            html=self.op.open(url+'/').read()
            self.token=re.search(rb"const token='([a-f0-9]{64})'",html).group(1).decode()
            assert self.req('/api/login',dict(name=n,password=pw or h.accounts.initial[n]))[0]==200
        def req(self,path,data=None):
            headers={'X-JIMPORT-Token':self.token}
            if data is not None:headers.update({'Origin':url,'Content-Type':'application/json'})
            try:
                with self.op.open(urllib.request.Request(url+path,headers=headers,data=json.dumps(data).encode() if data is not None else None),timeout=10) as r:return r.status,r.read()
            except urllib.error.HTTPError as e:return e.code,e.read()
    try:
        a=C('admin');v=C('vendedor');c=C('contador')
        h.accounts.change({'name':'admin'},dict(name='segundo',role='vendedor',active=True,password='fake-password-123'))
        v2=C('segundo','fake-password-123')
        initial=json.loads(store.get(KEY)['value'])
        data=dict(items=[dict(product='p1',qty=1)],person='c1',vat=15,method='Efectivo',request_id=str(uuid.uuid4()))
        rc,b=v.req('/api/vendor/sale',data);assert rc==200,b
        s=json.loads(b);sid=s['id']
        assert json.loads(v.req('/api/vendor/sale',data)[1])['id']==sid
        assert v.req('/api/vendor/sale',data|{'vat':12})[0]==400
        after=store.get(KEY)['value'];db=json.loads(after)
        assert len(db['sales'])==1 and db['products'][0]['stock']==initial['products'][0]['stock']-1
        assert len(db['cash'])==1 and len(db['journal'])>0
        assert v.req('/checkout?sale='+sid+'&auto=1')[0]==200
        rc,b=v.req('/api/checkout?sale='+sid);assert rc==200,b
        view=json.loads(b);assert view['summary']['customer']['name']=='Cliente ficticio'
        assert len(view['summary']['items'])==1 and 'cost' not in view['summary']['items'][0]
        for other in (v2,c):
            assert other.req('/api/checkout?sale='+sid)[0]==403
            assert other.req('/api/checkout/complete',{'sale_id':sid})[0]==403
        with patch('sri5.post_cert',side_effect=AssertionError('Network forbidden')):
            rc,b=v.req('/api/checkout/complete',{'sale_id':sid});assert rc==200,b
            job=json.loads(b);assert job['status']=='SIMULADO_AUTORIZADO_CERTIFICACION',job
            assert json.loads(v.req('/api/checkout/complete',{'sale_id':sid})[1])==job
            assert json.loads(a.req('/api/checkout/complete',{'sale_id':sid})[1])==job
            archive='/api/checkout/archive/'+str(job['id'])
            rc,b=v.req(archive);assert rc==200,b
            with zipfile.ZipFile(io.BytesIO(b)) as z:assert z.testzip() is None and 'factura-firmada.xml' in z.namelist()
            for other in (v2,c):assert other.req(archive)[0]==403
        assert store.get(KEY)['value']==after
        assert len(json.loads(v.req('/api/checkout?sale='+sid)[1])['jobs'])==1
    finally:h.shutdown();h.server_close()
print('PASS: checkout, retries, stock/cash/journal single write, mock-only SRI, archive and access isolation')
