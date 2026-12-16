import unittest
from datetime import datetime,timedelta,timezone
from cryptography import x509
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID
from fiscal import inspect_p12,access_key,signing_demo,simulate_sri
from sri_certificacion import valid_key
class Test(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.now=datetime.now(timezone.utc)
        key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
        n=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'CERTIFICADO FICTICIO JIMPORT')])
        c=x509.CertificateBuilder().subject_name(n).issuer_name(n).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(cls.now-timedelta(days=1)).not_valid_after(cls.now+timedelta(days=25)).sign(key,hashes.SHA256())
        cls.raw=pkcs12.serialize_key_and_certificates(b'DEMO',key,c,None,serialization.BestAvailableEncryption(b'fake-password'))
    def test_inspect(self):
        r=inspect_p12(self.raw,'fake-password',self.now)
        self.assertEqual(r['nivel'],'30 DIAS')
        self.assertTrue(r['estado'].startswith('VIGENTE'))
        self.assertNotIn('fake-password',str(r))
        self.assertNotIn('private',str(r).lower())
    def test_expired(self):
        self.assertTrue(inspect_p12(self.raw,'fake-password',self.now+timedelta(days=27))['estado'].startswith('VENCIDO'))
    def test_wrong_password(self):
        with self.assertRaises(ValueError):inspect_p12(self.raw,'wrong')
    def test_signature(self):
        self.assertIn('VERIFICADA',signing_demo()['estado'])
    def test_soap(self):
        key=access_key('15122026',1);self.assertEqual(valid_key(key),key)
        self.assertIn('no se conectó',simulate_sri()['aviso'])
if __name__=='__main__':unittest.main()
