"""Isolated local demo authorization, vendor operations and accountant reporting."""
import csv, hashlib, hmac, io, json, re, secrets, threading, time, uuid, zipfile
from datetime import datetime, timezone, timedelta
from decimal import Decimal, ROUND_HALF_UP
from xml.etree.ElementTree import Element, SubElement, tostring

KEY='jimport-erp-demo-v1'
ROLES={'admin','contador','vendedor'}
DEMO_ADMIN_PASSWORD='12345'  # solo instalación de ensayo localhost; nunca producción
def stamp():return datetime.now(timezone.utc).isoformat()
def uid():return str(uuid.uuid4())
def text(v,n=120):
    if not isinstance(v,str) or not v.strip() or len(v)>n:raise ValueError('Texto inválido.')
    return v.strip()
def amount(v):
    if type(v) is not int or not 0<=v<=100_000_000:raise ValueError('Importe inválido.')
    return v
def pwdhash(password,salt):
    return hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600_000).hex()
def password_ok(password):
    if not isinstance(password,str) or not 12<=len(password)<=128:raise ValueError('Contraseña de 12 a 128 caracteres.')
class Accounts:
    def __init__(self,store):
        self.store=store;self.sessions={};self.lock=threading.RLock();self.failed=[];self.initial={}
        with store.lock,store.connect() as c:
            c.execute('CREATE TABLE IF NOT EXISTS demo_users (name TEXT PRIMARY KEY,role TEXT NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,active INTEGER NOT NULL)')
            c.execute('CREATE TABLE IF NOT EXISTS fiscal_aux(id TEXT PRIMARY KEY,created TEXT NOT NULL,date TEXT NOT NULL,kind TEXT NOT NULL,doc TEXT NOT NULL,party TEXT NOT NULL,base INTEGER NOT NULL,tax INTEGER NOT NULL,notes TEXT NOT NULL)')
            if not c.execute('SELECT 1 FROM demo_users LIMIT 1').fetchone():
                for name,role in [('admin','admin'),('contador','contador'),('vendedor','vendedor')]:
                    pw=DEMO_ADMIN_PASSWORD if name=='admin' else secrets.token_urlsafe(13);salt=secrets.token_hex(16)
                    c.execute('INSERT INTO demo_users VALUES (?,?,?,?,1)',(name,role,salt,pwdhash(pw,salt)));self.initial[name]=pw
    def list_users(self):
        with self.store.connect() as c:return [dict(name=r[0],role=r[1],active=bool(r[2])) for r in c.execute('SELECT name,role,active FROM demo_users ORDER BY role,name')]
    def authenticate(self,name,password):
        if not isinstance(name,str) or not isinstance(password,str) or len(name)>40 or len(password)>128:raise PermissionError('Credenciales inválidas.')
        with self.lock:
            now=time.monotonic();self.failed=[x for x in self.failed if now-x<60]
            if len(self.failed)>=12:raise PermissionError('Demasiados intentos; espera un minuto.')
            with self.store.connect() as c:r=c.execute('SELECT role,salt,hash,active FROM demo_users WHERE name=?',(name.lower(),)).fetchone()
            candidate=pwdhash(password,r[1] if r else '00'*16)
            if not r or not r[3] or not hmac.compare_digest(candidate,r[2]):
                self.failed.append(now);raise PermissionError('Credenciales inválidas.')
            self.failed=[];self.sessions={k:v for k,v in self.sessions.items() if v[2]>now}
            token=secrets.token_urlsafe(32);self.sessions[token]=(name.lower(),r[0],now+8*3600)
            return token,r[0]
    def session(self,token):
        with self.lock:
            v=self.sessions.get(token)
            if not v or time.monotonic()>v[2]:return None
            with self.store.connect() as c:r=c.execute('SELECT role,active FROM demo_users WHERE name=?',(v[0],)).fetchone()
            if not r or not r[1] or r[0]!=v[1]:return None
            return {'name':v[0],'role':v[1]}
    def logout(self,token):
        with self.lock:self.sessions.pop(token,None)
    def change(self,actor,data):
        name=text(data['name'],32).lower()
        if not re.fullmatch('[a-z0-9_.-]{3,32}',name):raise ValueError('Usuario: 3 a 32 caracteres alfanuméricos.')
        role=data['role'];active=data['active'];pw=data.get('password','')
        if role not in ROLES or type(active) is not bool:raise ValueError('Rol inválido.')
        with self.lock,self.store.lock,self.store.connect() as c:
            old=c.execute('SELECT role,salt,hash,active FROM demo_users WHERE name=?',(name,)).fetchone()
            if name==actor['name'] and (role!='admin' or not active):raise ValueError('No puedes quitar tu propio acceso administrativo.')
            if pw:
                password_ok(pw);salt=secrets.token_hex(16);digest=pwdhash(pw,salt)
            elif old:salt,digest=old[1:3]
            else:raise ValueError('Se requiere contraseña inicial.')
            c.execute('INSERT INTO demo_users VALUES (?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET role=excluded.role,salt=excluded.salt,hash=excluded.hash,active=excluded.active',(name,role,salt,digest,int(active)))
            c.execute('INSERT INTO events(created,action,detail) VALUES(?,?,?)',(stamp(),'usuario',actor['name']+' actualizó '+name))
            self.sessions={k:v for k,v in self.sessions.items() if v[0]!=name or (name==actor['name'] and not pw)}
        self.store.changed=True
    def reset_admin(self):
        pw=DEMO_ADMIN_PASSWORD;salt=secrets.token_hex(16)
        with self.lock,self.store.lock,self.store.connect() as c:
            c.execute("INSERT INTO demo_users VALUES('admin','admin',?,?,1) ON CONFLICT(name) DO UPDATE SET role='admin',salt=excluded.salt,hash=excluded.hash,active=1",(salt,pwdhash(pw,salt)))
            self.sessions={k:v for k,v in self.sessions.items() if v[0]!='admin'}
            self.store.changed=True
        return pw

def demo_seed():
    return {'mode':'DEMO','version':1,'products':[
        dict(id='p1',sku='DEMO-UG30',barcode='789000000001',name='UGREEN Cargador USB-C 30W',stock=12,min=3,cost=1200,price=2290),
        dict(id='p2',sku='DEMO-AN20',barcode='789000000002',name='Anker Power Bank 20.000 mAh',stock=8,min=3,cost=2600,price=4590),
        dict(id='p3',sku='DEMO-C100',barcode='789000000003',name='UGREEN Cable USB-C 100W',stock=2,min=4,cost=450,price=990)],
        'customers':[dict(id='c1',name='Cliente ficticio',doc='DEMO-001',email='cliente@example.invalid',phone='0000000000',address='Prueba')],
        'suppliers':[dict(id='s1',name='Proveedor ficticio',doc='DEMO-002',email='proveedor@example.invalid',phone='0000000000')],
        **{k:[] for k in ('sales','purchases','cash','journal','warranties','service','invoices','moves')}}
def snapshot(store):return json.loads(store.get(KEY)['value'])
def catalog(store,actor):
    db=snapshot(store)
    return {'products':[{k:p.get(k,'') for k in ('id','sku','barcode','name','stock','price')} for p in db['products']],
            'customers':[{k:c.get(k,'') for k in ('id','name','doc','doc_type','email','phone','address')} for c in db['customers']],
            'sales':[{k:s[k] for k in ('id','ref','date','total','method') if k in s}|{'draft':any(i.get('saleId')==s['id'] for i in db['invoices'])} for s in db['sales'] if s.get('seller')==actor['name']]}
def mutate(store,fn):
    with store.lock:
        v=store.get(KEY);db=json.loads(v['value']);result=fn(db);store.put(KEY,json.dumps(db,ensure_ascii=False),v['revision']);return result
CUSTOMER_FIELDS=('name','doc','doc_type','email','phone','address')
def customer_data(data):
    kind=data.get('doc_type','')
    doc=text(data['doc'],30)
    if not doc.startswith('DEMO-'):raise ValueError('Utiliza identificaciones ficticias con prefijo DEMO-.')
    if kind and kind not in ('04','05','06'):raise ValueError('Tipo de identificación de ensayo inválido.')
    patterns={'04':r'DEMO-\d{13}','05':r'DEMO-\d{10}','06':r'DEMO-[A-Za-z0-9]{1,15}'}
    if kind and not re.fullmatch(patterns[kind],doc):raise ValueError('Identificación de prueba: DEMO- seguido de 10 dígitos (cédula), 13 (RUC) o pasaporte ficticio.')
    result=dict(name=text(data['name'],120),doc=doc,doc_type=kind)
    for k,n in [('email',120),('phone',40),('address',200)]:
        v=data.get(k,'')
        if not isinstance(v,str) or len(v)>n:raise ValueError('Datos de contacto inválidos.')
        result[k]=v.strip()
    if result['email'] and not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',result['email']):raise ValueError('Correo inválido.')
    return result
def customer_snapshot(c):return {k:c.get(k,'') for k in CUSTOMER_FIELDS}
def select_customer(db,person,new=None):
    if person=='__new__':
        c=customer_data(new or {})
        if any(x['doc']==c['doc'] for x in db['customers']):raise ValueError('Identificación ya registrada; selecciónala de la lista.')
        c['id']=uid();db['customers'].append(c);return c
    if person=='__cf__':
        c=next((x for x in db['customers'] if x.get('doc_type')=='07'),None)
        if not c:
            c=dict(id=uid(),name='CONSUMIDOR FINAL',doc='9999999999999',doc_type='07',email='',phone='',address='');db['customers'].append(c)
        return c
    c=next((x for x in db['customers'] if x['id']==person),None)
    if not c:raise ValueError('Cliente inválido.')
    return c
def vendor_customer(store,actor,data):
    info=customer_data(data);doc=info['doc']
    def change(db):
        if any(c['doc']==doc for c in db['customers']):raise ValueError('Identificación duplicada.')
        x=dict(id=uid(),**info);db['customers'].append(x);return x
    return mutate(store,change)
def vendor_sale(store,actor,data):
    if not isinstance(data.get('items'),list) or not 1<=len(data['items'])<=100:raise ValueError('Añade productos.')
    method=data['method'];vat=data['vat']
    if method not in ('Efectivo','Transferencia','Crédito') or type(vat) is not int or not 0<=vat<=100:raise ValueError('Pago o porcentaje de ensayo inválido.')
    request=data.get('request_id')
    fingerprint=None
    if request is not None:
        if not isinstance(request,str) or not re.fullmatch(r'[0-9a-fA-F-]{36}',request):raise ValueError('Identificador de operación inválido.')
        fingerprint=hashlib.sha256(json.dumps({'person':data['person'],'new_customer':data.get('new_customer'),'vat':vat,'method':method,'items':[{'product':i['product'],'qty':i['qty']} for i in data['items']]},sort_keys=True).encode()).hexdigest()
    def change(db):
        if request is not None:
            prior=next((s for s in db['sales'] if s.get('seller')==actor['name'] and s.get('request_id')==request),None)
            if prior:
                if prior.get('request_fingerprint')!=fingerprint:raise ValueError('La operación ya fue registrada con otros datos. Consulta tus ventas; no vuelvas a registrarla.')
                return {k:prior[k] for k in ('id','ref','total')}
        customer=select_customer(db,data['person'],data.get('new_customer'));person=customer['id']
        products={p['id']:p for p in db['products']};counts={};items=[]
        for i in data['items']:
            p=products.get(i['product']);q=i['qty']
            if not p or type(q) is not int or q<=0 or q>10000:raise ValueError('Cantidad inválida.')
            counts[p['id']]=counts.get(p['id'],0)+q
            if counts[p['id']]>p['stock']:raise ValueError('Stock insuficiente.')
            items.append(dict(product=p['id'],sku=p['sku'],name=p['name'],qty=q,price=p['price'],cost=p['cost'],sub=q*p['price']))
        net=sum(i['sub'] for i in items);tax=sum(int((Decimal(i['sub'])*vat/100).quantize(Decimal('1'),rounding=ROUND_HALF_UP)) for i in items);total=net+tax;cogs=sum(i['qty']*i['cost'] for i in items)
        amount(total);dt=stamp();ref='V-'+str(len(db['sales'])+1).zfill(4);sale=dict(id=uid(),ref=ref,person=person,items=items,vat=vat,net=net,tax=tax,total=total,cogs=cogs,method=method,date=dt,seller=actor['name'])
        sale['customer_snapshot']=customer_snapshot(customer)
        if request is not None:sale.update(request_id=request,request_fingerprint=fingerprint)
        db['sales'].append(sale)
        for p,q in counts.items():
            products[p]['stock']-=q;db['moves'].append(dict(id=uid(),product=products[p]['name'],sku=products[p]['sku'],qty=-q,ref=ref,date=dt))
        a={'Efectivo':'Caja','Transferencia':'Bancos','Crédito':'Cuentas por cobrar'}[method]
        db['journal'].append(dict(id=uid(),ref=ref,date=dt,lines=[dict(account=acc,debit=d,credit=c) for acc,d,c in [(a,total,0),('Ventas',0,net),('IVA por pagar',0,tax),('Costo de ventas',cogs,0),('Inventario',0,cogs)]]))
        if method=='Efectivo':db['cash'].append(dict(id=uid(),label='Venta '+ref,amount=total,date=dt))
        return {k:sale[k] for k in ('id','ref','total')}
    return mutate(store,change)
def vendor_draft(store,actor,data):
    def change(db):
        s=next((s for s in db['sales'] if s['id']==data['id'] and s.get('seller')==actor['name']),None)
        if not s:raise PermissionError('Venta no pertenece al vendedor.')
        if any(i.get('saleId')==s['id'] for i in db['invoices']):raise ValueError('Ya existe borrador.')
        ref='DEMO-F-'+str(len(db['invoices'])+1).zfill(5)
        db['invoices'].append(dict(id=uid(),saleId=s['id'],ref=ref,state='BORRADOR NO AUTORIZADO',date=stamp(),sale=s,customer=next(c for c in db['customers'] if c['id']==s['person'])))
        return {'ref':ref,'state':'BORRADOR NO AUTORIZADO'}
    return mutate(store,change)

def aux_add(store,actor,data):
    kind=data['kind'];date=data['date']
    if kind not in ('RETENCION IVA RECIBIDA','RETENCION RENTA RECIBIDA','RETENCION IVA EMITIDA','RETENCION RENTA EMITIDA','NOTA CREDITO VENTA','NOTA CREDITO COMPRA'):raise ValueError('Tipo inválido.')
    datetime.strptime(date,'%Y-%m-%d')
    doc=text(data['doc'],60)
    if not doc.startswith('DEMO-'):raise ValueError('Usa referencia ficticia DEMO-.')
    with store.lock,store.connect() as c:
        c.execute('INSERT INTO fiscal_aux VALUES(?,?,?,?,?,?,?,?,?)',(uid(),stamp(),date,kind,doc,text(data['party']),amount(data['base']),amount(data['tax']),text(data['notes'],250)))
        c.execute('INSERT INTO events(created,action,detail) VALUES(?,?,?)',(stamp(),'auxiliar tributario',actor['name']+' '+kind+' '+doc))
    store.changed=True

def period_date(value):
    return (datetime.fromisoformat(value.replace('Z','+00:00')).astimezone(timezone(timedelta(hours=-5))).date().isoformat())
def report(store,start,end):
    a=datetime.strptime(start,'%Y-%m-%d');b=datetime.strptime(end,'%Y-%m-%d')
    if a>b or (b-a).days>366:raise ValueError('Periodo inválido (máximo 367 días).')
    db=snapshot(store);inrange=lambda x:start<=period_date(x['date'])<=end
    contacts={r['id']:r for r in db['customers']+db['suppliers']}
    invoices={i['saleId']:i for i in db['invoices']}
    def rows(kind):
        return [dict(ref=x['ref'],date=period_date(x['date']),party=contacts.get(x['person'],{}).get('name',''),doc=contacts.get(x['person'],{}).get('doc',''),vat=x['vat'],net=x['net'],tax=x['tax'],total=x['total'],method=x['method'],seller=x.get('seller','admin'),status=invoices.get(x['id'],{}).get('state','SIN COMPROBANTE FISCAL') if kind=='sales' else 'SIN XML PROVEEDOR VERIFICADO') for x in db[kind] if inrange(x)]
    sales,purchases=rows('sales'),rows('purchases')
    ledger=[dict(date=period_date(j['date']),ref=j['ref'],**l) for j in db['journal'] if inrange(j) for l in j['lines']]
    cash=[dict(date=period_date(x['date']),label=x['label'],amount=x['amount']) for x in db['cash'] if inrange(x)]
    aux=[]
    with store.connect() as c:
        for r in c.execute('SELECT date,kind,doc,party,base,tax,notes FROM fiscal_aux WHERE date BETWEEN ? AND ? ORDER BY date',(start,end)):aux.append(dict(zip(('date','kind','doc','party','base','tax','notes'),r)))
    group=[]
    for kind,rr in [('VENTAS',sales),('COMPRAS',purchases)]:
        for rate in sorted({r['vat'] for r in rr}):
            subset=[r for r in rr if r['vat']==rate];group.append(dict(tipo=kind,tasa_ensayo=rate,base=sum(r['net'] for r in subset),iva=sum(r['tax'] for r in subset),total=sum(r['total'] for r in subset)))
    balances={}
    for l in ledger:
        d=balances.setdefault(l['account'],{'cuenta':l['account'],'debe':0,'haber':0});d['debe']+=l['debit'];d['haber']+=l['credit']
    def balance(account):return balances.get(account,{}).get('debe',0)-balances.get(account,{}).get('haber',0)
    credit=[]
    for kind in ('sales','purchases'):
        for x in db[kind]:
            if x['method']!='Crédito' or period_date(x['date'])>end:continue
            paid=sum(j['settlement']['amount'] for j in db['journal'] if period_date(j['date'])<=end and j.get('settlement',{}).get('kind')==kind and j['settlement'].get('id')==x['id'])
            credit.append(dict(tipo=kind,ref=x['ref'],party=contacts.get(x['person'],{}).get('name',''),total=x['total'],abonos=paid,saldo=x['total']-paid))
    return dict(start=start,end=end,sales=sales,purchases=purchases,ledger=ledger,cash=cash,aux=aux,iva=group,balances=list(balances.values()),credit=credit,summary=dict(ventas=sum(r['net'] for r in sales),compras=sum(r['net'] for r in purchases),iva_ventas=sum(r['tax'] for r in sales),iva_compras=sum(r['tax'] for r in purchases),costo=balance('Costo de ventas'),gastos=balance('Gastos de prueba'),resultado=-balance('Ventas')-balance('Costo de ventas')-balance('Gastos de prueba'),debe=sum(l['debit'] for l in ledger),haber=sum(l['credit'] for l in ledger)))

MONEY={'net','tax','total','base','iva','debit','credit','debe','haber','amount','abonos','saldo','ventas','compras','iva_ventas','iva_compras','costo','gastos','resultado'}
def csv_bytes(rows,headers):
    out=io.StringIO();w=csv.writer(out,delimiter=';');w.writerow(headers)
    for row in rows:
        vals=[]
        for k in headers:
            v=row.get(k,'')
            if k in MONEY and type(v) is int:v=f'{Decimal(v)/100:.2f}'
            elif isinstance(v,str) and v.lstrip().startswith(('=','+','-','@','\t','\r')):v="'"+v
            vals.append(v)
        w.writerow(vals)
    return ('\ufeff'+out.getvalue()).encode('utf-8')
def report_zip(r):
    out=io.BytesIO()
    docfields=['ref','date','party','doc','vat','net','tax','total','method','seller','status']
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
        for name,rows,fields in [
          ('ventas',r['sales'],docfields),('compras',r['purchases'],docfields),
          ('iva_por_tarifa_ensayo',r['iva'],['tipo','tasa_ensayo','base','iva','total']),
          ('retenciones_notas_credito_auxiliar',r['aux'],['date','kind','doc','party','base','tax','notes']),
          ('libro_diario',r['ledger'],['date','ref','account','debit','credit']),
          ('balance_comprobacion',r['balances'],['cuenta','debe','haber']),
          ('caja',r['cash'],['date','label','amount']),
          ('saldos_por_cobrar_pagar',r['credit'],['tipo','ref','party','total','abonos','saldo']),
          ('resultado_renta_borrador',[r['summary']],list(r['summary']))]:
            z.writestr(name+'_DEMO.csv',csv_bytes(rows,fields))
        z.writestr('LEER_ANTES_DE_USAR.txt','DEMO NO PRESENTAR AL SRI. Periodo '+r['start']+' a '+r['end']+'\nValores en USD. Auxiliares no modifican contabilidad ni liquidan impuestos. ATS: faltan RUC, autorizaciones, tipo de sustento, establecimientos, formas de pago oficiales y retenciones validadas. Usar plantilla oficial y revisar con contador. No es XML ATS ni declaración. El IVA de ensayo no es tasa legal. Inventario inicial no conciliado. Sin documentos autorizados.')
    return out.getvalue()
