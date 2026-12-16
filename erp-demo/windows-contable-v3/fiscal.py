"""Local PKCS#12 inspection and simulated signing. Never connects to SRI."""
import base64, re
from datetime import datetime, timezone, timedelta
from xml.etree import ElementTree as ET

def libraries():
    try:
        from cryptography.hazmat.primitives.serialization import pkcs12, Encoding
        from cryptography.hazmat.primitives import hashes
        from cryptography.hazmat.primitives.asymmetric import rsa,padding
        from cryptography import x509
        from cryptography.x509.oid import NameOID
        return pkcs12,Encoding,hashes,rsa,padding,x509,NameOID
    except ImportError:
        raise ValueError('Falta el componente gratuito cryptography. Ejecuta Preparar firma local.cmd.')

def inspect_p12(raw,password,now=None):
    pkcs12,encoding,hashes,rsa,padding,x509,oid=libraries()
    if not 0<len(raw)<=2_000_000 or not isinstance(password,str) or len(password)>512:
        raise ValueError('Archivo o contraseña inválidos.')
    try: key,cert,chain=pkcs12.load_key_and_certificates(raw,password.encode('utf-8'))
    except (ValueError,TypeError): raise ValueError('No se pudo abrir la firma. Revisa archivo y contraseña.') from None
    if not key or not cert:raise ValueError('El archivo no contiene certificado y clave privada.')
    now=now or datetime.now(timezone.utc)
    start,end=cert.not_valid_before_utc,cert.not_valid_after_utc
    days=(end-now).days
    def name(n):
        a=n.get_attributes_for_oid(oid.COMMON_NAME)
        return a[0].value if a else 'No consta nombre común'
    state='VIGENTE POR FECHAS' if start<=now<=end else 'VENCIDO O AÚN NO VIGENTE'
    return dict(titular=name(cert.subject),emisor=name(cert.issuer),desde=start.isoformat(),hasta=end.isoformat(),
                dias=days,estado=state,alerta=days<=60,nivel='VENCIDO' if days<0 else '7 DIAS' if days<=7 else '30 DIAS' if days<=30 else '60 DIAS' if days<=60 else 'SIN ALERTA',algoritmo='RSA' if isinstance(key,rsa.RSAPrivateKey) else type(key).__name__,
                aviso='Solo lectura local. No se verificó revocación, confianza del emisor ni habilitación SRI.')

def signing_demo():
    """Self-generated ephemeral key only. No user PKCS#12 accepted; no fiscal XML."""
    _,_,hashes,rsa,padding,_,_=libraries()
    k=rsa.generate_private_key(public_exponent=65537,key_size=2048)
    document=b'<jimportEnsayo ambiente="1" validez="NINGUNA">Firma de prueba con clave ficticia</jimportEnsayo>'
    signature=k.sign(document,padding.PKCS1v15(),hashes.SHA256())
    k.public_key().verify(signature,document,padding.PKCS1v15(),hashes.SHA256())
    return {'estado':'FIRMA CRIPTOGRAFICA DE ENSAYO VERIFICADA','algoritmo':'RSA-SHA256',
            'aviso':'Clave efímera ficticia. No es firma XAdES-BES, factura ni autorización SRI.'}

def access_key(date,sequence):
    if not re.fullmatch(r'\d{8}',date) or type(sequence) is not int or not 1<=sequence<=999999999:
        raise ValueError('Referencia de ensayo inválida')
    # Deliberately fictitious RUC, fixed certification only.
    prefix=date+'01'+'0000000000000'+'1'+'001001'+f'{sequence:09d}'+'12345678'+'1'
    check=11-sum(int(x)*(2+i%6) for i,x in enumerate(reversed(prefix)))%11
    return prefix+str({11:0,10:1}.get(check,check))

def simulate_sri():
    from sri_certificacion import authorization_request
    key=access_key('15122026',1)
    body=authorization_request(key)
    assert b'autorizacionComprobante' in body
    return {'ambiente':'1 · certificación','clave':key,'estado':'SOLICITUD LOCAL PREPARADA',
            'aviso':'RUC ficticio; no se conectó al SRI. No recibido ni autorizado.'}
