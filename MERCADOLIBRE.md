# Mercado Libre Ecuador — JIMPORT
App ID: 5123576616998167. Callback: https://jimport-web.vercel.app/api/mercadolibre/callback.
1. En Vercel → jimport-web → Settings → Environment Variables, añadir JIMPORT_ML_CLIENT_SECRET como Secret, únicamente Production. No compartir el valor. Conservar JIMPORT_ML_ENCRYPTION_KEY y SUPABASE_SERVICE_ROLE_KEY existentes.
2. Desplegar nuevamente. Entrar a admin.html y conectar la cuenta ecuatoriana.
3. Preparar categoría, modalidad, atributos, precio y existencias por producto. Usar Validar seleccionados sin publicar. La API de validación no crea anuncios.
4. Solo después de comprobar autorización y validación, añadir JIMPORT_ML_LIVE=true en Production y redesplegar. El envío requiere confirmación de administrador.
5. Seleccionar fichas preparadas y publicar. Se revisa SKU estable JIMPORT-<UUID> y hay registro de creación exclusivo por vendedor/producto. Un envío incierto no se vuelve a crear; comprobar SKU antes de cualquier acción. Las publicaciones antiguas sin SKU JIMPORT deberán vincularse manualmente antes de crear otras.
6. Actualizar precio y stock es manual, usando los valores actuales de la web y solo publicaciones vinculadas. No modifica ERP ni inventario web; no sincroniza ventas entrantes ni pedidos.
Las categorías y atributos varían por producto y deben revisarse; no se asignan automáticamente. Las comisiones dependen de la modalidad de Mercado Libre.
Migración SQL independiente: mercadolibre-secure.sql. Las credenciales se cifran en servidor, los estados persisten por vendedor. Pruebas locales: node tests/test-mercadolibre.cjs (todas las llamadas HTTP simuladas).

## Preparación automática
En el administrador, elige la modalidad (gratuita por defecto; Clásica puede cobrar comisiones), pulsa Preparar y validar todo el catálogo. Cada producto consulta el predictor MEC, los atributos oficiales y las modalidades disponibles para el vendedor. Solo se usan datos reales del catálogo; no se inventan códigos GTIN ni características. Las fichas aceptadas quedan marcadas VALIDADO y las rechazadas REVISAR; el lote puede pausarse y continuarse. Publicar todos los validados exige habilitación de envío real y confirmación posterior. No se garantiza disponibilidad de modalidad gratuita ni aceptación de todos los productos.
