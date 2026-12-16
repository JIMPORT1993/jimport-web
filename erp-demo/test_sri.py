import unittest
import xml.etree.ElementTree as ET
from sri_certificacion import valid_key, signed_invoice, receipt_request, authorization_request, BASE
def key(env="1"):
    prefix="1512202601"+"0000000000000"+env+"001001"+"000000001"+"12345678"+"1"
    total=sum(int(x)*(2+i%6) for i,x in enumerate(reversed(prefix)))
    check=11-total%11
    return prefix+str(0 if check==11 else 1 if check==10 else check)
def doc(env="1", sig=True):
    signature='<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><ds:SignatureValue>TEST_ONLY</ds:SignatureValue><x:QualifyingProperties xmlns:x="http://uri.etsi.org/01903/v1.3.2#"/></ds:Signature>' if sig else ""
    return f'<factura><infoTributaria><ambiente>{env}</ambiente><codDoc>01</codDoc><claveAcceso>{key(env)}</claveAcceso></infoTributaria>{signature}</factura>'.encode()
class Test(unittest.TestCase):
    def test_certification(self):
        self.assertEqual(signed_invoice(doc()),key())
        self.assertIn(b'validarComprobante',receipt_request(doc()))
        self.assertIn(b'autorizacionComprobante',authorization_request(key()))
        self.assertIn('celcer.sri.gob.ec',BASE)
    def test_reject_production(self):
        with self.assertRaises(ValueError): signed_invoice(doc("2"))
        with self.assertRaises(ValueError): valid_key(key("2"))
    def test_unsigned(self):
        with self.assertRaises(ValueError): signed_invoice(doc(sig=False))
    def test_draft(self):
        with self.assertRaises(ValueError): signed_invoice(b'<jimportBorrador/>')
    def test_entities(self):
        with self.assertRaises(ValueError): signed_invoice(b'<!DOCTYPE factura><factura/>')
if __name__=='__main__': unittest.main()
