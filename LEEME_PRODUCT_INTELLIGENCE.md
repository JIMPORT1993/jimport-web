# JIMPORT Product Intelligence

## Qué incorpora
- Reemplaza el importador limitado a Amazon por una investigación de hasta 4 URLs por producto.
- Fuentes permitidas: NOVUS Ecuador, Amazon y una lista explícita de fabricantes (UGREEN, ANKER, DJI, JBL, Logitech, Baseus, Belkin, Apple, Samsung, Sony, Xiaomi, Motorola, Soundcore, Razer, HP, Lenovo y ASUS).
- Recupera metadatos públicos y datos `Product` en JSON-LD; envía los datos recuperados y el formulario actual a Gemini para producir una ficha original en español.
- Devuelve descripción, puntos de venta, especificaciones confirmadas, compatibilidad, usos, contenido de caja, recomendaciones, advertencias, nivel de confianza y fuentes.
- Permite revisar, copiar, aplicar texto y seleccionar URLs de imágenes. La imagen solo se aplica si el administrador marca que tiene autorización comercial.
- No guarda automáticamente. El usuario debe pulsar el botón normal «Guardar producto».

## Configuración
- Requiere `GEMINI_API_KEY` en Vercel → Project Settings → Environment Variables (Production y Preview según corresponda).
- Usa la sesión autenticada de Supabase del administrador. No se crea ninguna tabla ni migración SQL.
- El endpoint valida la sesión con Supabase, limita dominios, HTTPS, redirecciones, 4 URLs y tiempos de espera. No permite dominios arbitrarios.

## Uso
1. Desplegar el repositorio completo en GitHub/Vercel.
2. Iniciar sesión en el administrador y abrir/crear un producto.
3. Pegar una URL de NOVUS y otra del fabricante, una por línea (máximo 4).
4. Pulsar «Investigar y generar ficha».
5. Revisar la comparación, warnings, fuentes y variante exacta.
6. Aplicar la descripción. Si se cuenta con autorización comercial, marcar la casilla y aplicar imágenes.
7. Revisar el formulario y pulsar «Guardar producto».

## Límites importantes
- Las páginas pueden bloquear consultas automáticas o devolver CAPTCHA; el sistema no evade esas restricciones.
- Solo se extraen metadatos públicos y JSON-LD. Si un sitio no expone información, se mostrará como fuente no disponible.
- Las imágenes son candidatas obtenidas de metadatos de la propia fuente. No se descargan, no se re-alojan y no se presume una licencia. El administrador debe verificar el permiso comercial.
- La IA no sustituye la verificación del SKU/variante. Las contradicciones se muestran como advertencias y los datos no confirmados no deben publicarse.
- No se modifica precio, precio mayorista, inventario, promociones, UUID ni otras funciones del catálogo.

## Pruebas realizadas
- Sintaxis de `api/product-research.js` y `product-intelligence-admin.js` con Node.
- Validación de estructura HTML y presencia de endpoint, interfaz y enlace al script.
- No se ha desplegado en Vercel ni se ha probado con credenciales reales ni con páginas que requieran sesión. La disponibilidad de Gemini depende de la variable de entorno.
