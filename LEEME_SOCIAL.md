# JIMPORT Social Catalog Premium

## Qué hace
- Los flyers visuales de este flujo se generan sin precios impresos. El precio interno se conserva para validar cambios del catálogo; el texto de publicación puede incluir el precio vigente.
- Usa el mismo origen público dinámico de Meta (`/api/meta-catalog.csv`); no modifica el catálogo ni la conexión de WhatsApp.
- Añade al panel admin una herramienta de búsqueda y diseño, fotos reales, precio, textos, JPG descargable de publicación 4:5, 1:1 o historia 9:16.
- Cada producto nuevo guardado en Supabase después de instalar la migración queda registrado automáticamente en una cola. No se publican masivamente los productos existentes.
- El flujo de GitHub procesa una ficha elegible por ejecución y la publica en Facebook e Instagram por separado. No requiere publicidad, IA de pago ni Canva. Espera a que el producto esté visible, en stock y tenga fotografía y precio en el feed.
- El precio de una publicación antigua no cambia; se indica que es el precio al publicar y se enlaza el catálogo actual. Añade el enlace https://jimport-web.vercel.app/ al perfil de Instagram para que el texto de la publicación pueda dirigir allí al cliente.
- Un cambio de foto, precio o descripción no vuelve a publicar automáticamente el mismo producto. El generador siempre lee los datos actuales del feed (puede haber hasta unos minutos de caché).

## A. Instalar generador y cola (sin activar publicaciones todavía)
1. Haz copia de seguridad de tu repositorio actual. Copia `jimport-social-admin.js` a su raíz. El archivo `admin.html` de este parche corresponde a la copia de tu proyecto del 5 de diciembre de 2026 y solo añade una etiqueta script. Si has modificado admin.html desde entonces **no lo reemplaces**: añade únicamente esta línea justo antes de `</body>`:
   ```html
   <script src="jimport-social-admin.js?v=20261205-1" defer></script>
   ```
2. Guarda los cambios en GitHub y deja que Vercel despliegue. En Supabase > SQL Editor > New query, ejecuta el contenido de `JIMPORT_SOCIAL.sql`. Es una migración aditiva e idempotente; usa la función de administrador existente jimport_is_admin. No modifica las fichas, imágenes, stock ni precios.
3. Inicia sesión en el admin de JIMPORT; verás **Social Catalog Premium**. Busca un producto y descarga el diseño. Si la foto es externa y bloquea la lectura CORS, usa una foto alojada en tu tienda/Supabase. Para publicar a mano (gratis), abre Meta Business Suite, sube JPG y copia el texto. 
4. Para comprobar la cola, selecciona un producto y pulsa "Añadir a cola automática". No puede repetirse un ID ya publicado. Las altas nuevas se encolan al guardar aunque cierres el admin.

## B. Autorizar la publicación automática (una sola vez)
No se puede activar por el simple hecho de tener WhatsApp, Facebook e Instagram vinculados: las API de publicación necesitan una autorización independiente. No envíes tokens ni contraseñas por chat; no los guardes en config.js ni en ningún archivo público.
1. Crea una app en https://developers.facebook.com/apps/ y configura acceso oficial de Facebook Login para tu página y la cuenta profesional de Instagram enlazada. Necesitas permisos de página `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` e Instagram `instagram_basic`, `instagram_content_publish`; Meta puede requerir revisión, verificación o permisos avanzados según tu app/cuenta. Usa un token válido que sí tenga los permisos y acceso a la cuenta de destino; para Instagram esta implementación usa **Instagram API con Facebook Login** (graph.facebook.com), no la variante Instagram Login. Los tokens pueden vencer/revocarse y deben renovarse.
2. Verifica que los IDs de página y cuenta Instagram sean los de JIMPORT. En el repositorio GitHub > Settings > Secrets and variables > Actions > New repository secret, configura:
   - JIMPORT_SUPABASE_URL: URL del mismo proyecto.
   - JIMPORT_SUPABASE_SERVICE_KEY: clave legacy JWT service_role de Supabase (secreta, bypass RLS; solo en GitHub Secrets, nunca en el frontend). No uses la clave anon.
   - JIMPORT_META_PAGE_ID: ID de la página de Facebook.
   - JIMPORT_META_PAGE_TOKEN: Page access token de esa página.
   - JIMPORT_META_IG_ID: ID de Instagram Business vinculado.
   - JIMPORT_META_IG_TOKEN: token válido para Instagram API con Facebook Login y publicación.
   Puedes configurar solo un canal al principio; el otro se mantendrá pendiente.
3. Copia las carpetas `scripts/` y `.github/workflows/` del parche al repositorio, respetando las rutas (incluida la carpeta oculta .github). Commit/push en la rama predeterminada. No reemplaces otros archivos existentes.
4. Ve a Actions > JIMPORT Social Catalog > Run workflow con "Simular sin publicar" activado. Genera una muestra descargable en Artifacts si hay un producto elegible; no escribe en la cola ni publica. 
5. En Settings > Secrets and variables > Actions > Variables agrega `JIMPORT_SOCIAL_ENABLED` = `true`. Opcionalmente `JIMPORT_META_GRAPH_VERSION` = `v27.0` (o versión habilitada para tu app). Ejecuta el workflow manualmente sin la simulación para probar una ficha; comprueba los dos perfiles y el historial en el admin.
6. Desde entonces, los horarios programados son 09:17, 13:17 y 19:17 Ecuador (pueden retrasarse en GitHub); a lo sumo un nuevo producto por ejecución, en ambos canales si están autorizados. No se requiere dejar la computadora encendida. Para pausar pon la variable en false o deshabilita el workflow.

## Costos y seguridad
- GitHub Actions estándar de repositorios públicos es gratuito; privados tienen cuota incluida. El flujo tiene límite de 5 minutos por ejecución y 3 ejecuciones programadas diarias (hasta ~465 minutos/mes en este flujo en un mes de 31 días, más ejecuciones manuales). Revisa tus cuotas totales y configura presupuesto de Actions en $0 para no incurrir en cargos. Usa los planes existentes de almacenamiento y alojamiento sin ampliación; las nuevas imágenes ocupan espacio en el bucket jimport-social. Revisa consumo y no actives opciones de pago.
- El bucket jimport-social es público solo para JPG comerciales que Meta necesita descargar; los tokens y la cola no se publican.
- Si un canal falla o queda "Verificar publicación", verifica primero el perfil antes de reintentar desde admin (y que la ejecución haya terminado). El sistema no reintenta resultados inciertos automáticamente, para evitar duplicados. El otro canal no se vuelve a publicar si ya está marcado como publicado.
- El campo "precio" sigue el precio de tu fuente Meta, que puede corresponder a promociones/modo de precios activo de tu tienda; revisa en el administrador antes de autorizar publicaciones.
- Si una foto no se puede descargar, el flujo prueba alternativas del feed. Si falla la primera ficha, prueba hasta cuatro fichas adicionales. Las pendientes sin stock no se publican.
- Los diseños/manual y la publicación orgánica no habilitan la tienda nativa Instagram/Facebook Shopping en Ecuador.

## Estado de verificación
Se ejecutaron comprobaciones de sintaxis JS/Python, render JPG con una foto real de JIMPORT y pruebas simuladas del flujo con estados por canal. No se ha desplegado en tu cuenta ni ejecutado una publicación real: falta autorizar los canales en Meta y configurar el repositorio.
