# JIMPORT AI Image & Social Catalog

Actualización aditiva para el proyecto `jimport-web` recibido en `9090.zip`.

## Qué agrega

- Un módulo nuevo dentro de `/social-studio.html`: **AI Image & Social Catalog**.
- Lista de productos pendientes, con imagen generada, aprobados y publicados.
- Los productos salen automáticamente de **Pendientes** cuando guardas la imagen generada.
- Selección del producto principal y hasta 7 productos adicionales (8 tarjetas en total), con vista previa y controles para reordenar o quitar tarjetas.
- Prompt publicitario personalizado para ChatGPT usando la ficha del catálogo; prohíbe precios, símbolos monetarios, descuentos inventados y logos duplicados.
- Un botón único abre ChatGPT y prepara el prompt con enlaces públicos a la foto del producto y al logo original.
- Importación del flyer generado desde archivo. El navegador no puede adjuntar archivos automáticamente a una conversación de la cuenta personal de ChatGPT.
- Guardado de la imagen en Supabase y creación del carrusel interactivo de productos.
- Página pública `/social-campaign.html?id=...` con la imagen principal y tarjetas deslizables que llevan a las fichas exactas del catálogo.
- Aprobación manual con confirmación de que el flyer no contiene precios.
- Publicación manual e independiente de carruseles nativos (2–10 imágenes) en Facebook e Instagram mediante la API `/api/marketing-ai`.
- Las diapositivas se preparan como JPG 4:5 y se guardan en Supabase Storage antes de enviarlas a Meta.
- Estado por red: pendiente, publicando, publicado, error o resultado incierto.
- Edición del texto y selección/orden de productos desde JIMPORT Studio; opción de quitar el flyer o iniciar una nueva versión sin borrar el historial publicado.
- Historial por campaña y producto. Sincroniza los resultados con el registro de `/api/marketing-ai` y también intenta leer la cola social antigua para mostrar publicaciones anteriores si sus columnas están disponibles.

## Importante: cómo se genera la imagen

La generación usa la cuenta de ChatGPT del administrador: Studio copia el prompt y abre ChatGPT. El administrador adjunta la fotografía real y el logo descargados desde Studio, genera la imagen y vuelve a importarla. Esta actualización no llama directamente a la API de imágenes de OpenAI ni añade cargos de API.

## Qué se publica

- Facebook e Instagram reciben un carrusel nativo con el flyer como primera diapositiva y fotografías JPG del catálogo después.
- Facebook incluye el enlace directo al producto principal y el enlace a la página de destino de la campaña.
- La página de destino presenta los productos relacionados; cada imagen y botón abre la ficha exacta del producto en JIMPORT.
- Instagram no convierte los enlaces del pie de foto en enlaces clicables. Comparte la página de destino mediante el sticker de enlace de una historia o en la biografía.
- El carrusel nativo es de 2 a 10 imágenes. Si el catálogo no ofrece al menos una foto distinta del flyer, Studio bloquea la publicación en vez de crear un carrusel falso.

## Instalación

1. Haz una copia de seguridad del repositorio y de Supabase.
2. Ejecuta `JIMPORT_AI_IMAGE_CATALOG.sql` una sola vez en Supabase > SQL Editor > Run. Requiere que exista la función `public.jimport_is_admin()`.
3. Descomprime el parche y combina su contenido con la raíz del proyecto, conservando las carpetas.
4. Sube los cambios a GitHub y espera el despliegue de Vercel.
5. Abre `https://jimport-web.vercel.app/social-studio.html` e inicia sesión como administrador.
6. En AI Image & Social Catalog, elige un producto, descarga su foto y el logo, copia el prompt, genera la imagen en ChatGPT, impórtala, selecciona productos del carrusel, guarda, aprueba y publica por red.

## Meta / Vercel

La publicación reutiliza `api/marketing-ai.js`. Para conectar Facebook e Instagram se requiere configurar las variables privadas que ya espera ese endpoint:

- `SOCIAL_ORIGIN` = `https://jimport-web.vercel.app`
- `SOCIAL_ENCRYPTION_KEY` = clave hexadecimal aleatoria de 64 caracteres
- `SUPABASE_SERVICE_ROLE_KEY` = clave de servicio de Supabase (solo en Vercel, nunca en el navegador)
- `META_APP_ID`
- `META_APP_SECRET`
- `META_GRAPH_VERSION` (por ejemplo, la versión vigente de tu app)
- `FB_PAGE_ID`

Después, pulsa **Conectar Meta** en el panel de Studio y autoriza la página de Facebook y la cuenta profesional de Instagram asociada. Meta puede exigir permisos y revisión de la aplicación. No pegues secretos en GitHub ni en el chat.

## Protección contra publicaciones duplicadas

Cada campaña usa un UUID y cada red tiene un registro independiente en `jimport_marketing_posts`. Si Meta devuelve un resultado incierto o la conexión se corta después de iniciar el envío, Studio marca **Verificar antes de reintentar** y bloquea el botón para evitar duplicar publicaciones. Comprueba la red social antes de tomar otra acción.

## Límites y alcance

- El flyer se normaliza a 1080 × 1350 JPG y se comprime para el envío.
- La lista se construye con productos disponibles en el feed público de Meta (`/api/meta-catalog.csv`).
- La verificación de que no hay precios en el diseño es manual mediante una casilla obligatoria; no se usa OCR automático.
- La publicación requiere que la API Meta esté configurada y que las tablas/permisos estén instalados.
- No se programan publicaciones futuras en esta actualización; el administrador decide cuándo publicar.
- La cola de publicación anterior no se borra ni se modifica.

## Verificaciones realizadas

- Sintaxis de `jimport-ai-image-catalog.js` y `jimport-social-campaign.js`.
- IDs HTML duplicados y referencias JS faltantes.
- Integridad del ZIP de entrega.
- Pruebas existentes de Python del flujo social.

No se ha desplegado en la cuenta del usuario ni se ha ejecutado la migración contra su Supabase real.
