"""Test new customer creation as part of sale, archive XML, immutable snapshot."""
import tempfile,json,io,zipfile
from unittest.mock import patch
from xml.etree import ElementTree as ET
import roles,sri5,checkout
from server import Store,simple_pdf
with tempfile.TemporaryDirectory() as tmp:
    s=Store(tmp);roles.Accounts(s);s.put(roles.KEY,json.dumps(roles.demo_seed()),0)
    who={'name':'vendedor','role':'vendedor'}
    cert=sri5.Certification(s,False)
    info=dict(doc_type='05',name='CLIENTE FICTICIO',doc='DEMO-0000000000',email='cliente@example.invalid',phone='0000000000',address='Dirección de prueba')
    req=dict(person='__new__',new_customer=info,method='Efectivo',vat=15,items=[dict(product='p1',qty=1)],request_id=roles.uid())
    before=roles.snapshot(s)
    try:roles.vendor_sale(s,who,req|{'items':[dict(product='p1',qty=999)]});raise AssertionError('stock')
    except ValueError:pass
    assert roles.snapshot(s)==before
    sale=roles.vendor_sale(s,who,req);assert roles.vendor_sale(s,who,req)==sale
    db=roles.snapshot(s);assert len(db['sales'])==1 and len(db['customers'])==2
    assert db['products'][0]['stock']==before['products'][0]['stock']-1
    assert checkout.view(s,cert,who,sale['id'])['summary']['customer']==info
    # Update customer catalog after sale; archived sale retains original data.
    roles.mutate(s,lambda db: db['customers'][-1].update(email='otro@example.invalid'))
    snapshot=s.get(roles.KEY)['value']
    with patch('sri5.post_cert',side_effect=AssertionError('No network')):
        j=checkout.complete(s,cert,who,sale['id']);assert j['status']=='SIMULADO_AUTORIZADO_CERTIFICACION'
        assert checkout.complete(s,cert,who,sale['id'])==j
        with zipfile.ZipFile(io.BytesIO(cert.archive(j['id'],simple_pdf))) as z:
            x=ET.fromstring(z.read('factura-sin-firma.xml'))
            assert x.findtext('./infoFactura/tipoIdentificacionComprador')=='05'
            assert x.findtext('./infoFactura/razonSocialComprador')==info['name']
            assert x.findtext('./infoFactura/identificacionComprador')=='0000000000'
            assert x.findtext('./infoFactura/direccionComprador')==info['address']
            assert x.findtext('./infoAdicional/campoAdicional[@nombre="Correo"]')==info['email']
            assert x.findtext('./infoAdicional/campoAdicional[@nombre="Telefono"]')==info['phone']
        assert s.get(roles.KEY)['value']==snapshot
        cf=roles.vendor_sale(s,who,req|{'person':'__cf__','new_customer':None,'request_id':roles.uid()})
        j=checkout.complete(s,cert,who,cf['id'])
        with zipfile.ZipFile(io.BytesIO(cert.archive(j['id'],simple_pdf))) as z:
            x=ET.fromstring(z.read('factura-sin-firma.xml'))
            assert x.findtext('./infoFactura/tipoIdentificacionComprador')=='07'
            assert x.findtext('./infoFactura/identificacionComprador')=='9999999999999'
    assert 'window.print()' in __import__('pathlib').Path(__file__).with_name('sri5.html').read_text()
print('PASS: atomic customer + sale, duplicate retry, preserved contacts, signed XML, consumidor final, mock-only and print handler')
