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

## Selección manual de publicaciones gratuitas
1. En el administrador, Mercado Libre Ecuador → Cargar catálogo y comprobar conexión.
2. Marca hasta 15 productos individuales (puedes buscar, filtrar validados y ver solo seleccionados). La selección no publica ni modifica datos.
3. Pulsa Preparar y validar seleccionados. Se consultan categoría MEC, atributos y disponibilidad de la modalidad gratuita. Si un producto requiere ajustes, prepara su ficha.
4. Comprueba los cupos activos de toda la cuenta. Publicar seleccionados gratis exige que todos estén validados, que haya cupos suficientes y confirmación expresa. El servidor vuelve a consultar el cupo, comprueba la modalidad gratuita, cargos de creación y de venta iguales a cero, stock y duplicados, y valida la ficha.
5. Cada publicación gratuita ofrece como máximo una unidad. El stock real de la web y ERP no se modifica. Las actualizaciones de stock de Mercado Libre también se limitan a una unidad.
6. Los estados inciertos se mantienen bloqueados hasta verificar el SKU. No se publican automáticamente productos ni modalidades pagadas. El límite anual de ventas nuevas sigue siendo 25 según el caso 505798110; la disponibilidad de la cuenta y categoría es decidida por Mercado Libre. El contador muestra cupos activos, no ventas anuales.
7. Los trabajos de preparación en segundo plano ya no pueden crear anuncios.

Pruebas simuladas: `node tests/test-mercadolibre.cjs` y `node tests/test-mercadolibre-selector.cjs` (sin peticiones reales).
