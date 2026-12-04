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


## Selector de modalidad de precio semanal (V4)

En el administrador, dentro de «Ofertas de la semana», existe ahora el selector
«Precio base para Ofertas de la semana», con las mismas tres opciones que la
configuración general: Precio al público, Precio al por mayor y Precio LIVE.

La selección controla cuál de los tres precios semanales configurados por producto
se publica en el catálogo y se usa en el carrito y el mensaje de WhatsApp. Los
tres valores (Público, LIVE y Mayorista) siguen siendo editables de forma
independiente para cada producto. La selección semanal se guarda dentro del JSON
`weekly_offer` en `jimport_store_settings`; no requiere una nueva columna ni una
migración adicional.


## V5 — Carrusel semanal y sustitución del showcase

Cuando existen ofertas semanales activas y dentro de su periodo programado:
- Se oculta el bloque superior «PRODUCTOS DEL CATÁLOGO» (`.jp-desktop-showcase`).
- Se muestra la sección «Ofertas de la semana» en su lugar funcional, usando el mismo componente de tarjeta del carrusel del catálogo (`productCardMarkup`), con imágenes, precio vigente, botón de pedido y acceso a WhatsApp.
- Se incorporan controles anterior/siguiente, paginación visual y avance automático cuando hay más de 12 productos.

Cuando no hay campaña semanal activa o no hay productos elegibles, la sección semanal se oculta y vuelve a mostrarse «PRODUCTOS DEL CATÁLOGO».
No se requiere una migración SQL adicional.


## Versión V6 – Corrección del carrusel y ubicación

- Se corrigió el contenedor `#weeklyProducts`: ya no aplica el `grid-auto-flow: column`
  del antiguo diseño de tarjetas semanales, que comprimía el carrusel en columnas
  verticales estrechas.
- El carrusel interno usa ahora el ancho disponible y conserva la presentación de
  tarjetas del catálogo: cuatro columnas en escritorio, dos en tablet y una en móvil.
- La sección «Ofertas de la semana» se movió inmediatamente después del encabezado
  principal. Cuando la campaña está activa y hay productos semanales disponibles,
  aparece como la primera sección de contenido. Cuando está inactiva, permanece oculta.
- No se modifica la base de datos ni se requiere ejecutar SQL nuevamente.


## Versión V7 – Diseño igual al catálogo

- Se replicaron en la sección semanal los estilos de las tarjetas del catálogo original:
  fondo oscuro, borde, imagen centrada, título, marca, precio, disponibilidad y botón
  «Añadir al pedido».
- Se aplicaron los estilos del botón flotante de WhatsApp también dentro de Ofertas
  semanales. El icono queda limitado a 18 × 18 px dentro de un botón circular de 36 px.
- La etiqueta «OFERTA SEMANAL» usa un distintivo ámbar pequeño, sin alterar la
  distribución de la tarjeta.
- Se mantienen la ubicación como primera sección activa, el carrusel y los controles.
- No se requiere SQL adicional.


## Versión V8 – Mismo tamaño exacto que Productos del catálogo

Se ajustó únicamente la presentación de las tarjetas y del carrusel dentro de
«Ofertas de la semana» para que utilicen las mismas reglas visuales del catálogo
original: cuatro columnas en escritorio, dos en móvil/tablet según los puntos de
corte originales, mismas medidas de tarjeta, imagen, títulos, marca, precios,
etiquetas, botón de WhatsApp y botón de pedido.

No se modificaron la sección del catálogo, la configuración de precios, el
administrador, la lógica de ofertas, la base de datos ni el resto del sitio.
No requiere ejecutar SQL.


## Versión V9 – Imágenes centradas y carrusel igual al catálogo

- Se ajustó solamente el área de imagen de las tarjetas semanales: tamaño compacto
  igual al del catálogo, imagen centrada, `object-fit: contain`, sin recortes ni
  ampliación desproporcionada.
- En escritorio la altura de imagen sigue la medida del catálogo (90–170 px);
  en móvil utiliza el mismo comportamiento compacto responsive.
- Las flechas del carrusel ahora cambian páginas de 12 productos con el mismo
  efecto de transición «wave» del carrusel de Productos del catálogo.
- Se conserva la tarjeta, precio, botón de pedido, WhatsApp, etiqueta semanal y
  demás secciones sin modificaciones.
- No requiere ejecutar SQL.


## Versión V10 – Ubicación y presentación premium semanal

- La sección «Ofertas de la semana» se ubica ahora dentro del contenido principal,
  inmediatamente antes de «Lo que opinan nuestros clientes».
- Se conserva el mismo marcado de tarjetas `catalog-teaser` generado por la
  función compartida del catálogo, sin cambiar dimensiones, imagen, texto, precio,
  disponibilidad ni botones de cada producto.
- Se renovó únicamente el marco de la sección: fondo premium azul noche, brillos
  sutiles, línea luminosa animada, cuenta regresiva destacada, entradas suaves de
  tarjetas, flechas y barra de progreso.
- El carrusel conserva el avance por páginas y la transición wave.
- El catálogo, el administrador, los precios y las demás secciones no se modifican.
- No requiere ejecutar SQL.


## Versión V11 – Bajo la pantalla principal y diseño más dinámico

- La sección se coloca inmediatamente después del bloque principal de portada
  (incluyendo el showcase superior) y antes del resto del contenido de la página.
- Se diseñó una cabecera premium con sello WEEKLY DEALS, acentos dorados, brillos,
  órbitas luminosas y animaciones sutiles.
- El contador conserva su función y recibe un tratamiento visual más destacado.
- Las animaciones respetan la preferencia del navegador por movimiento reducido.
- No se modificó el tamaño, estructura ni estilo interno de las tarjetas de producto.
- No se alteraron precios, administrador, catálogo ni base de datos. No requiere SQL.
