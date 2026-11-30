ACTUALIZACIÓN JIMPORT – OFERTAS SEMANALES Y RASTREO

Incluye:
1. Ofertas semanales desde el administrador: selección múltiple de productos, porcentaje de descuento, nombre de campaña, fecha/hora de inicio y finalización, activar/pausar y eliminar.
2. Bloque animado de ofertas semanales en la página principal. Los precios promocionales se calculan sobre la modalidad global activa (Público, Mayorista o LIVE) sin modificar los precios guardados.
3. Rastreo de Servientrega en la página principal. El cliente escribe su número de guía, se abre la página oficial y el número se copia para pegarlo en el formulario de Servientrega.

PASOS OBLIGATORIOS
1. Haz una copia de seguridad de tu proyecto actual.
2. Entra a Supabase > SQL Editor.
3. Abre y ejecuta el archivo OFERTAS_SEMANALES_SUPABASE.sql.
4. Sube el contenido de esta carpeta al mismo proyecto de JIMPORT, conservando config.js con tus credenciales actuales de Supabase.
5. Publica/deploya y prueba primero una oferta con un producto, con inicio actual y finalización futura.
6. Entra al administrador, crea la oferta y comprueba la sección en la portada.

IMPORTANTE
- No se modifican los precios originales del catálogo.
- Las ofertas se activan y vencen automáticamente según las fechas y horas guardadas.
- El rastreo consulta la plataforma oficial de Servientrega; esta web no recibe estados de envío directamente ni suplanta la API de Servientrega. Por eso se abre la página oficial y se facilita copiar la guía.
- No reemplaces tu config.js por uno vacío o de ejemplo.
