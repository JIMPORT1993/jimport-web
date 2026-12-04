# Etapa 3
104 registros conservados; 5 difieren del CSV original en nombre o descripción.
Se corrigió la condición SQL que comparaba contra los valores nuevos en vez de los originales, y la reapertura del visor y eliminación de URLs duplicadas.
Fuente adicional: https://eu.ugreen.com/es-es/products/ugreen-nexode-power-bank-200w-25000mah (SKU base 35525; sufijo B no confirmado; dimensiones y peso omitidos por discrepancias regionales).
Pruebas: node --check de ambos JS; igualdad de todos los campos protegidos.
No se descargaron imágenes: DNS externo no disponible. No se verificaron licencias, ni se ejecutaron pruebas visuales o Supabase real. No se completó investigación de 104 modelos.
Instalación: conservar configuración local; usar JIMPORT_ETAPA3_DATOS.sql en lugar del SQL de etapa 2; revisar filas afectadas. Aplicar migración de galería si falta. Commit y push después de probar en Vercel Preview.
