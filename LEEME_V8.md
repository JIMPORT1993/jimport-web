# JIMPORT SMART CATALOG MATCH V8

## Correcciones
- Miniaturas: normaliza URLs HTTPS, URLs relativas y rutas Shopify; si Predictive Search no entrega imagen, consulta el JSON público `/products/{handle}.js` para recuperar `featured_image` e `images`.
- Imágenes rotas: muestra un recuadro «Imagen no disponible» en lugar del icono roto del navegador.
- Imagen JIMPORT: prueba `image_url`, `image`, `thumbnail`, `featured_image` y primera imagen de `gallery_images`/`images`.
- Pendientes: cada producto procesado queda en una bandeja local persistente hasta marcarlo resuelto. Los productos sin coincidencia o cuya coincidencia no se selecciona quedan disponibles para investigar otra fuente.
- Otras fuentes: cada pendiente tiene un enlace de búsqueda en Google y un campo para pegar una URL HTTPS de otra tienda o fabricante.
- Investigación existente: «Abrir editor e investigar» abre el producto con `JIMPORT_OPEN_PRODUCT`, carga la URL en `jpResearchUrls` y lleva al botón existente `jpResearchGenerate` de JIMPORT Product Intelligence. No genera ni guarda sin revisión.
- El listado pendiente se guarda en `localStorage` del navegador y equipo donde se hizo la revisión. Exporta el CSV como respaldo si vas a cambiar de navegador/equipo.
- Se actualizan los parámetros de versión CSS/JS a V8 para evitar caché anterior.

## Instalación
Reemplazar en el repositorio:
- `admin.html`
- `catalog-match-admin.js`
- `catalog-match-admin.css`
- `api/novus-catalog-search.js`

No reemplazar `admin.js`, `product-intelligence-admin.js`, `config.js` ni otros módulos. No requiere SQL, cambios de Supabase, ni tocar precios, stock, campañas o fotos guardadas.

## Flujo
1. Inicia sesión y ejecuta «Buscar coincidencias en NOVUS».
2. Los productos procesados se guardan en pendientes hasta resolverlos manualmente.
3. Si no hay coincidencia o no eliges una, ve a «Productos pendientes de investigar».
4. Abre «Buscar en otras tiendas / fabricante», pega el enlace externo y pulsa «Abrir editor e investigar».
5. En el editor existente, revisa la URL y pulsa «Investigar y generar ficha». Revisa resultados, elige imágenes permitidas y guarda con el botón habitual.
6. Pulsa «Marcar como resuelto» cuando termines. Esto solo retira el registro de la bandeja; no borra ni modifica el producto.

## Limitaciones
- La miniatura de un producto de JIMPORT solo se verá si su URL guardada es válida y accesible desde el navegador.
- Algunas tiendas bloquean la carga externa de imágenes. En ese caso se muestra el placeholder, sin imagen rota.
- Los pendientes se guardan localmente en el navegador, no en Supabase. La lista no se comparte automáticamente entre equipos.
- La búsqueda de otras tiendas se abre en Google; el usuario elige una fuente y pega su enlace. La investigación sigue usando el módulo Product Intelligence existente.
- La consulta real a NOVUS debe probarse después de desplegar en Vercel.
