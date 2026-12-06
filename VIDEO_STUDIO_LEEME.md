# Videos propios en JIMPORT Studio

## Qué hace
- Permite subir videos MP4 propios de hasta 40 MB.
- Relaciona cada video con un producto del catálogo.
- Guarda el archivo en el bucket público `jimport-studio-videos`.
- Crea una página pública con reproductor, metadatos para compartir y botón a la ficha exacta del producto.
- Permite copiar el enlace, ocultar/publicar y eliminar videos.
- Incluye un prompt para que ChatGPT prepare ganchos, guion, textos, descripciones y CTA con información real del catálogo.

## Instalación necesaria
1. Ejecuta `VIDEO_STUDIO_JIMPORT.sql` una sola vez en Supabase SQL Editor.
2. Sube el proyecto al repositorio `JIMPORT1993/jimport-web` manteniendo las carpetas.
3. Espera a que Vercel termine el despliegue.
4. Abre `/social-studio.html` desde tu dominio y entra con la cuenta administradora.

## Uso
1. Selecciona el producto al que debe llevar el video.
2. Escribe un título y, si deseas, una descripción.
3. Selecciona el MP4 y revisa la vista previa.
4. Pulsa `Subir video y crear enlace`.
5. Copia el enlace público y compártelo.

## Importante
- Máximo 40 MB por archivo; formato MP4.
- La página pública presenta el video y un botón que abre `/?producto=ID`.
- Facebook puede compartir el enlace de la página; Instagram permite enlazarlo mediante sticker en historias o enlace de biografía. En Reels/TikTok, el enlace externo en la descripción no siempre es clicable.
- El Studio crea el enlace y aloja el video, pero no sube automáticamente el archivo a las redes sociales.
- No modifica las publicaciones aprobadas ni la cola existente.
