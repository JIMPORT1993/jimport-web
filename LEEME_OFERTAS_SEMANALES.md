# JIMPORT – Ofertas semanales (actualización visual)

## Cambios
- El administrador muestra los productos en tarjetas tipo catálogo, con fotografía centrada, nombre, marca/modelo y casilla para incluirlos en la campaña.
- Cada producto permite configurar por separado el precio semanal Público, Live y Mayorista.
- Los precios son enteros y se mantienen independientes por modalidad.
- La vista previa indica el precio semanal y la referencia calculada a partir del porcentaje.
- La página principal presenta las ofertas en tarjetas centradas con imagen de producto.
- Se mantiene el rastreo mediante enlace al portal oficial; no se incorpora API ni servicio de pago de Servientrega.

## Instalación
1. Haz una copia de seguridad del repositorio y de la configuración de Supabase.
2. Reemplaza en GitHub únicamente los archivos incluidos en este ZIP.
3. Si aún no ejecutaste `JIMPORT_OFERTAS_SEMANALES.sql`, revísalo y ejecútalo en Supabase. Si ya lo ejecutaste para la versión anterior, no hace falta volver a ejecutarlo.
4. Abre el administrador, selecciona los productos, define los precios de cada modalidad y guarda la campaña.

## Importante
- Público, Live y Mayorista se muestran según la modalidad de precio activa en la tienda.
- El precio semanal configurado para cada modalidad se usa en catálogo, ficha, carrito y consulta de compra a través de la lógica existente.
- No se modifican los precios base del catálogo.
- Antes de publicar, prueba una campaña con un producto y verifica las tres modalidades.
