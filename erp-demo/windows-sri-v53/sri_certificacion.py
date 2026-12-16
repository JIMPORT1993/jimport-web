"""Offline SOAP construction prototype for Ecuador SRI OFFLINE 2.34. Test environment only.
Requires an independently XSD-validated and electronically signed XML.
No credentials, certificates, or production routes. Dry-run by default.
"""
import base64
import re
import xml.etree.ElementTree as ET

BASE = "https://celcer.sri.gob.ec/comprobantes-electronicos-ws/"
RECEIPT = BASE + "RecepcionComprobantesOffline"
AUTH = BASE + "AutorizacionComprobantesOffline"
SOAP = "http://schemas.xmlsoap.org/soap/envelope/"
DS = "http://www.w3.org/2000/09/xmldsig#"
MAX_BYTES = 1_000_000

def parse_xml(raw):
    if len(raw) > MAX_BYTES:
        raise ValueError("XML demasiado grande")
    # Only UTF-8 input, no DTD, entity, or external reference parsing.
    text = raw.decode("utf-8-sig")
    if re.search(r"<!\s*(DOCTYPE|ENTITY)", text, re.I):
        raise ValueError("DTD/entidades no admitidas")
    return ET.fromstring(text)

def valid_key(key):
    if not re.fullmatch(r"[0-9]{49}", key or "") or key[23] != "1":
        raise ValueError("Clave de acceso no corresponde a certificación (ambiente 1)")
    total = sum(int(x) * (2 + i % 6) for i, x in enumerate(reversed(key[:-1])))
    check = 11 - total % 11
    check = 0 if check == 11 else 1 if check == 10 else check
    if int(key[-1]) != check:
        raise ValueError("Dígito verificador de clave inválido")
    return key

def signed_invoice(raw):
    root = parse_xml(raw)
    if root.tag != "factura" or root.findtext("./infoTributaria/ambiente") != "1":
        raise ValueError("Solo factura XML del ambiente 1; se rechazan borradores y producción")
    if root.findtext("./infoTributaria/codDoc") != "01":
        raise ValueError("Tipo de comprobante distinto de factura")
    key = valid_key(root.findtext("./infoTributaria/claveAcceso"))
    # Presence only; NOT signature verification, certificate validation, or XSD validation.
    signatures = root.findall(f"./{{{DS}}}Signature")
    if len(signatures) != 1 or not signatures[0].findtext(f"{{{DS}}}SignatureValue"):
        raise ValueError("Falta firma XML. Debe firmarse y validarse con una herramienta XAdES-BES")
    if not any(e.tag.endswith("}QualifyingProperties") for e in signatures[0].iter()):
        raise ValueError("Faltan propiedades XAdES")
    return key

def envelope(namespace, operation, parameter, value):
    root = ET.Element(f"{{{SOAP}}}Envelope")
    body = ET.SubElement(root, f"{{{SOAP}}}Body")
    op = ET.SubElement(body, f"{{{namespace}}}{operation}")
    ET.SubElement(op, parameter).text = value
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)

def receipt_request(raw):
    signed_invoice(raw)
    return envelope("http://ec.gob.sri.ws.recepcion", "validarComprobante", "xml", base64.b64encode(raw).decode("ascii"))

def authorization_request(key):
    return envelope("http://ec.gob.sri.ws.autorizacion", "autorizacionComprobante", "claveAccesoComprobante", valid_key(key))

