import base64, json, tempfile, threading, urllib.request, urllib.error, re, sqlite3, contextlib, io
from http.cookiejar import CookieJar
from pathlib import Path
from server import Store, KEY, TABLES, Conflict, make_server
from xml.etree.ElementTree import fromstring

with tempfile.TemporaryDirectory() as t:
    s=Store(t)
    data={'mode':'DEMO','version':1,**{k:[] for k in TABLES}}
    data['products']=[{'id':'DEMO-P1','name':'Foto de ensayo','stock':3,'cost':100,'price':200}]
    assert s.put(KEY,json.dumps(data),0)['revision']==1
    assert s.stats()['backups']==1
    data['products'][0]['stock']=2
    sale={'id':'DEMO-S1','ref':'V-TEST','items':[{'name':'Producto','sku':'DEMO','qty':1,'price':200}],'net':200,'tax':30,'total':230}
    data['sales']=[sale]
    data['invoices']=[{'id':'DEMO-F1','ref':'DEMO-F1','sale':sale,'customer':{'name':'Cliente ficticio'},'state':'BORRADOR NO AUTORIZADO'}]
    assert s.put(KEY,json.dumps(data),1)['revision']==2
    try: s.put(KEY,json.dumps(data),1);raise AssertionError('CAS failed')
    except Conflict: pass
    png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Bn8AAAAASUVORK5CYII=')
    s.upload('products','DEMO-P1','foto.png',png)
    files=s.files()
    assert len(files)==3
    for f in files:
        name,mime,content=s.file(f['id'])
        if mime=='application/pdf':assert content.startswith(b'%PDF-') and b'SIN VALIDEZ TRIBUTARIA' in content
        if mime=='application/xml':assert fromstring(content).attrib['validez']=='NINGUNA'
        if mime=='image/png':assert content==png
    old=json.loads(s.history(1));assert old['products'][0]['stock']==3
    s.put(KEY+'-sync-state',json.dumps({'owner':'demo-only','rev':2,'hash':'a'*64}),0)
    backup=s.maybe_backup(force=True)
    with sqlite3.connect(Path(t)/'Respaldos'/backup) as b:
        assert b.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
        assert b.execute('SELECT count(*) FROM files').fetchone()[0]==3
        assert b.execute('SELECT count(*) FROM history').fetchone()[0]==2
    s2=Store(t);assert json.loads(s2.get(KEY)['value'])['products'][0]['stock']==2
    assert s2.stats()['files']==3
    with contextlib.redirect_stdout(io.StringIO()):server=make_server(s2,Path(__file__).with_name('index.html'),0)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    url=f'http://127.0.0.1:{server.server_port}'
    opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
    def request(path,token=None,body=None,origin=None):
        headers={}
        if token:headers['X-JIMPORT-Token']=token
        if body is not None:headers.update({'Content-Type':'application/json','Origin':origin or url})
        try:
            with opener.open(urllib.request.Request(url+path,headers=headers,data=json.dumps(body).encode() if body is not None else None),timeout=5) as response:return response.status,response.read()
        except urllib.error.HTTPError as e:return e.code,e.read()
    try:
        code,html=request('/');assert code==200
        token=re.search(rb"const token='([a-f0-9]{64})'",html).group(1).decode()
        assert request('/api/login',token,{'name':'admin','password':server.accounts.initial['admin']})[0]==200
        assert request('/api/stats')[0]==403
        assert request('/api/stats',token)[0]==200
        assert request('/api/backup',token,{},'https://other.invalid')[0]==403
        assert request('/api/state',token,{'key':KEY,'expected':1,'value':json.dumps(data)})[0]==409
        assert request('/api/state',token,{'key':KEY,'expected':2,'value':json.dumps(data)})[0]==200
        assert request('/api/history/1',token)[0]==200
        assert request('/api/files/'+files[0]['id'],token)[0]==200
        assert request('/api/backup',token,{})[0]==200
    finally:server.shutdown();server.server_close()
print('PASS: SQLite persistence, transactional CAS, stock history, attachment bytes, PDF/XML drafts, backup integrity, restart, HTTP token and origin guards.')
