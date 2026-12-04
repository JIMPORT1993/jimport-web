# Instalación de actualización JIMPORT — Galería de producto

## Archivos modificados / añadidos
- `app.js`: controles de galería, navegación táctil y visor ampliado.
- `jimport-index.css`: estilos adaptables para galería y visor.
- `index.html`: solo se actualizó el parámetro de versión del CSS.
- `admin.html`: contenedor de vista previa y carga del módulo de galería.
- `admin-gallery-preview.js`: vista previa y eliminación individual de URLs adicionales.
- `jimport-admin.css`: estilos de previsualización en el administrador.
- `JIMPORT_GALERIA_MIGRACION_SEGURA.sql`: migración aditiva, sin cambios de datos existentes.
- `JIMPORT_CATALOGO_104_ACTUALIZADO.csv` y `JIMPORT_CATALOGO_AUDITORIA_104.csv`: catálogo y auditoría de fuentes/pendientes.
- `INFORME_AUDITORIA_JIMPORT.md`: hallazgos, limitaciones y pruebas.

## Pasos
1. Haz una copia de seguridad del repositorio y de Supabase antes de publicar.
2. Descomprime este ZIP y abre la carpeta `jimport-web-main` con GitHub Desktop como repositorio local existente o copia su contenido al repositorio correspondiente.
3. Conserva el `config.js` original de tu proyecto. No lo reemplaces con otro archivo ni compartas sus claves privadas.
4. En Supabase, confirma que `public.products.gallery_images` existe y es `text[]`. Si no existe, ejecuta `JIMPORT_GALERIA_MIGRACION_SEGURA.sql` en SQL Editor. La migración solo añade la columna si falta; no actualiza ni elimina filas.
5. Revisa los cambios en GitHub Desktop. Confirma que `config.js`, credenciales, precios, stock y datos privados no se hayan cambiado.
6. Haz commit y push. Vercel publicará el despliegue según la configuración ya conectada.
7. Prueba primero una ficha de producto y un producto de prueba en el administrador. No uses un producto real para validar borrados.

## Pruebas de galería
- Abre una ficha en escritorio y pulsa miniaturas, anterior/siguiente y la imagen principal.
- Comprueba ampliación, cierre del visor y flechas izquierda/derecha.
- En móvil, desliza horizontalmente la imagen principal y comprueba que el desplazamiento vertical de la página siga funcionando.
- En `admin.html`, edita un producto de prueba; agrega URLs HTTPS de imágenes del mismo modelo y revisa la vista previa. El botón «Quitar» elimina la URL del campo, no el archivo remoto.
- Guarda y vuelve a abrir el producto para verificar que Supabase conserva `gallery_images`.

## Importante
El catálogo de auditoría diferencia coincidencias oficiales parciales y pendientes. No se han inventado especificaciones ni se han agregado fotos sin confirmar. La autorización comercial de las imágenes debe verificarse antes de usarlas en la tienda.
