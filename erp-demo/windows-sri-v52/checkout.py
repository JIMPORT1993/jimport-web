"""Single-sale checkout: authorized views, idempotent simulation, no fiscal side effects."""
import roles
def sale_for(store,actor,sale_id):
    if not isinstance(sale_id,str) or len(sale_id)>100:raise ValueError('Referencia inválida.')
    db=roles.snapshot(store)
    s=next((s for s in db['sales'] if s['id']==sale_id),None)
    if not s or not (actor['role']=='admin' or actor['role']=='vendedor' and s.get('seller')==actor['name']):
        raise PermissionError('Venta no disponible para este usuario.')
    return db,s
def view(store,cert,actor,sale_id):
    db,s=sale_for(store,actor,sale_id)
    current=next((x for x in db['customers'] if x['id']==s['person']),{});customer=s.get('customer_snapshot') or current
    with store.connect() as c:
        rows=c.execute('SELECT id,ref,mode,access_key,status,created,schema_hash,detail FROM sri5_jobs WHERE sale_id=? ORDER BY id DESC',(s['id'],)).fetchall()
    jobs=[dict(zip(('id','ref','mode','key','status','created','schema_hash','detail'),r)) for r in rows if actor['role']=='admin' or r[2]=='SIMULACION']
    summary={k:s.get(k) for k in ('id','ref','date','method','vat','net','tax','total')}
    summary['customer']=roles.customer_snapshot(customer)
    summary['items']=[{k:i.get(k) for k in ('sku','name','qty','price','sub')} for i in s['items']]
    return {'live':cert.allow_live and actor['role']=='admin','sales':[summary],'jobs':jobs,'summary':summary,'role':actor['role']}
def complete(store,cert,actor,sale_id):
    # Same RLock used by stock writes and certificate preparation/steps.
    with store.lock:
        sale_for(store,actor,sale_id)
        with store.connect() as c:
            row=c.execute("SELECT id,status FROM sri5_jobs WHERE sale_id=? AND mode='SIMULACION'",(sale_id,)).fetchone()
        if row:id,status=row
        else:
            x=cert.prepare({'sale_id':sale_id,'mode':'SIMULACION'});id,status=x['id'],x['status']
        if status=='PREPARADO':
            r=cert.step({'id':id,'phase':'receipt','outcome':'ok'});status=r['status']
        if status in ('SIMULADO_RECIBIDA','SIMULADO_PENDIENTE','SIMULADO_ENVIO_INCIERTO','EN_ENVIO'):
            r=cert.step({'id':id,'phase':'auth','outcome':'ok'});status=r['status']
        return {'id':id,'status':status}
def allowed_archive(store,actor,job):
    with store.connect() as c:row=c.execute('SELECT sale_id,mode FROM sri5_jobs WHERE id=?',(job,)).fetchone()
    if not row:raise PermissionError('Comprobante no disponible.')
    sale_for(store,actor,row[0])
    if actor['role']!='admin' and row[1]!='SIMULACION':raise PermissionError('Solo administrador puede consultar certificación.')
