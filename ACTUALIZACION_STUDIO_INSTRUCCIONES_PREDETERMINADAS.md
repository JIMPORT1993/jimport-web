# Actualización JIMPORT Studio — instrucciones predeterminadas

Esta actualización modifica únicamente `social-studio.html` y `jimport-social-studio.js`, y añade este archivo de referencia.

## Cambios
- El campo de instrucciones aparece precargado con el texto de JIMPORT.
- El texto se vuelve a cargar al cambiar de producto y se incluye en el prompt aunque el campo se deje vacío.
- El prompt incluye los datos disponibles del producto y exige usar el logo original, sin redibujarlo ni deformarlo.
- El logo original se lee de `assets/logo-jimport.png` (archivo ya presente en este proyecto).
- El botón de preparación descarga la foto del producto y el logo original como archivos separados, copia el prompt y abre ChatGPT.
- Se actualizó la versión del script para evitar caché del navegador.

## Instalación
1. Haz una copia de seguridad del repositorio.
2. Sube el contenido del ZIP al repositorio manteniendo las carpetas y rutas.
3. Conserva `config.js` y los secretos del proyecto; no los compartas.
4. Espera el despliegue de Vercel.
5. Abre `/social-studio.html`, selecciona un producto y verifica el campo precargado.
6. Pulsa **Descargar foto y logo + copiar prompt y abrir ChatGPT**. Adjunta los dos archivos descargados y pega el prompt.

No se modifican productos, precios, existencias, aprobaciones, publicaciones, tablas ni migraciones de Supabase.
