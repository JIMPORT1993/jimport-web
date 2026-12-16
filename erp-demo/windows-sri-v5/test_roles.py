import base64, contextlib, io, json, re, tempfile, threading, urllib.request, urllib.error, zipfile
from http.cookiejar import CookieJar
from pathlib import Path
from server import Store,make_server,KEY
from roles import period_date,stamp
with tempfile.TemporaryDirectory() as root:
    s=Store(root)
    with contextlib.redirect_stdout(io.StringIO()):h=make_server(s,Path(__file__).with_name('index.html'),0)
    thread=threading.Thread(target=h.serve_forever,daemon=True);thread.start()
    url=f'http://127.0.0.1:{h.server_port}'
    class Client:
        def __init__(self):
            self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
            with self.opener.open(url+'/') as r:html=r.read()
            self.token=re.search(rb"const token='([a-f0-9]{64})'",html).group(1).decode()
        def request(self,path,data=None,origin=None):
            heads={'X-JIMPORT-Token':self.token}
            if data is not None:heads.update({'Origin':origin or url,'Content-Type':'application/json'})
            req=urllib.request.Request(url+path,headers=heads,data=json.dumps(data).encode() if data is not None else None)
            try:
                with self.opener.open(req,timeout=10) as r:return r.status,r.read()
            except urllib.error.HTTPError as e:return e.code,e.read()
        def login(self,name,password):assert self.request('/api/login',dict(name=name,password=password))[0]==200
    try:
        anon=Client();assert anon.request('/api/state?key='+KEY)[0]==403
        assert anon.request('/api/reports?start=2026-01-01&end=2026-12-31')[0]==403
        a=Client();a.login('admin',h.accounts.initial['admin'])
        c=Client();c.login('contador',h.accounts.initial['contador'])
        v=Client();v.login('vendedor',h.accounts.initial['vendedor'])
        assert a.request('/api/users')[0]==200
        assert a.request('/api/users')[1].find(b'hash')==-1
        for client in (v,c):
            for endpoint in ('/api/users','/api/state?key='+KEY,'/api/files','/api/stats','/api/history/1'):
                assert client.request(endpoint)[0]==403,(endpoint,client.request(endpoint))
            for endpoint in ('/api/state','/api/fiscal/inspect','/api/fiscal/sign-test','/api/backup','/api/aux','/api/users'):
                assert client.request(endpoint,{})[0]==403,endpoint
        assert c.request('/api/vendor/catalog')[0]==403
        assert c.request('/api/vendor/sale',{})[0]==403
        catalog=json.loads(v.request('/api/vendor/catalog')[1]);assert 'cost' not in catalog['products'][0]
        assert v.request('/api/vendor/sale',dict(items=[dict(product='p1',qty=99)],person='c1',vat=15,method='Efectivo'))[0]==400
        rc,body=v.request('/api/vendor/sale',dict(items=[dict(product='p1',qty=2,price=1)],person='c1',vat=15,method='Efectivo'))
        assert rc==200,body
        sale=json.loads(body);assert sale['total']==5267 # price from server, not injected price
        assert v.request('/api/vendor/draft',{'id':sale['id']})[0]==200
        assert len(json.loads(v.request('/api/documents')[1]))==2
        assert v.request('/api/vendor/draft',{'id':sale['id']})[0]==400
        assert a.request('/api/users',{'name':'vendedor2','role':'vendedor','active':True,'password':'fake-demo-password-2'})[0]==200
        v2=Client();v2.login('vendedor2','fake-demo-password-2')
        assert json.loads(v2.request('/api/vendor/catalog')[1])['sales']==[]
        assert json.loads(v2.request('/api/documents')[1])==[]
        assert v2.request('/api/vendor/draft',{'id':sale['id']})[0]==403
        docid=json.loads(v.request('/api/documents')[1])[0]['id']
        assert v2.request('/api/documents/'+docid)[0]==403
        day=period_date(stamp());q='?start='+day+'&end='+day
        assert v.request('/api/reports'+q)[0]==403
        rc,body=c.request('/api/reports'+q);assert rc==200,body
        report=json.loads(body);assert report['summary']['ventas']==4580 and report['summary']['debe']==report['summary']['haber']
        rc,body=c.request('/api/reports/zip'+q);assert rc==200
        with zipfile.ZipFile(io.BytesIO(body)) as z:
            assert z.testzip() is None and 'ventas_DEMO.csv' in z.namelist() and len(z.namelist())==10
        assert c.request('/api/documents/'+docid)[0]==200
        assert a.request('/api/aux',{'kind':'RETENCION IVA RECIBIDA','date':day,'doc':'DEMO-RET','party':'Cliente ficticio','base':1000,'tax':150,'notes':'Ensayo'})[0]==200
        assert len(json.loads(c.request('/api/reports'+q)[1])['aux'])==1
        assert a.request('/api/users',{'name':'vendedor2','role':'vendedor','active':False,'password':''})[0]==200
        assert v2.request('/api/vendor/catalog')[0]==403
        assert a.request('/api/users',{},'https://invalid.example')[0]==403
        assert v.request('/api/logout',{})[0]==200
        assert v.request('/api/vendor/catalog')[0]==403
        assert json.loads(s.get(KEY)['value'])['products'][0]['stock']==10
    finally:h.shutdown();h.server_close()
print('PASS: local authentication, server-side RBAC, vendor price protection and stock, owner-only drafts, accountant report/ZIP, auxiliary registry, revocation, logout and cross-origin guard.')
