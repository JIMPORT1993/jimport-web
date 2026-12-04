# JIMPORT · Panel visual e inteligencia comercial

## Qué incluye
- Administrador de productos en tarjetas visuales con fotografía centrada y estado de publicación.
- Datos de precio público, mayorista, costo de llegada y margen bruto estimado.
- Filtros por texto, categoría, marca, disponibilidad de inventario, fotografía y rango de precios.
- Orden por fecha, nombre, precio o stock; paginación configurable.
- Acciones rápidas para editar, publicar/ocultar, eliminar y guardar disponibilidad.
- Estadísticas comerciales con botón para localizar un producto consultado en el selector de Ofertas de la Semana.
- Recomendaciones de revisión semanal basadas en búsquedas, consultas y búsquedas sin resultados.

## Instalación
1. Haz una copia de seguridad del proyecto actual.
2. Descomprime este ZIP y reemplaza los archivos del proyecto por los de esta versión, conservando cualquier archivo local que no esté incluido.
3. Comprueba que `config.js` conserva la URL y la clave pública de Supabase de tu proyecto. No publiques claves `service_role` ni secretos.
4. Sube los cambios a GitHub y espera el despliegue de Vercel.
5. Abre el administrador, inicia sesión y pulsa **Actualizar estadísticas**.

## Supabase
Esta mejora no requiere ejecutar SQL adicional. Utiliza las tablas, RPC, inventario privado y eventos ya configurados en la versión de JIMPORT.

## Cómo usar las recomendaciones cada semana
1. Revisa las palabras más buscadas y las búsquedas sin resultados.
2. Revisa los productos con más aperturas de ficha y los clics de WhatsApp.
3. En el producto que quieras promocionar, pulsa **Preparar en Ofertas de la Semana**.
4. En el selector semanal, marca el producto, selecciona el tipo de precio y guarda la configuración.
5. Antes de publicar, confirma stock, costo y margen. Los clics y consultas no equivalen a ventas.

## Nota
Las estadísticas solo mostrarán actividad que haya sido registrada. Si un producto no tiene fotografía, el panel muestra un marcador en lugar de inventar una imagen.
