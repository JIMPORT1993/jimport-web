# JIMPORT Studio 2.0 — actualización de marketing

## Qué incluye
- Flyers sin precios en el diseño manual de Studio, en los prompts de ChatGPT y en el flyer del flujo automático de GitHub Actions.
- El precio de catálogo permanece intacto. El control interno `approved_price` se conserva para detectar cambios de precio antes de publicar.
- Prompt de ChatGPT con selector de 1 diseño o 3 alternativas independientes, formato 4:5 / 9:16 / 1:1 y enfoque de campaña.
- Biblioteca privada en la nube para guardar flyers importados y recuperarlos desde otra computadora.
- Calendario editorial para organizar productos, canales, formatos y fechas. Es una agenda de planificación: no publica automáticamente en una hora programada.
- Analíticas reales de videos: vistas y clics al producto, deduplicadas por sesión y video.
- Panel de estado de Facebook, Instagram y Telegram a través de la API de Meta existente.
- Mantiene el flujo de aprobación existente; no publica sin aprobación.

## Instalación
1. Haz una copia de seguridad del repositorio y de la base de datos.
2. Ejecuta `JIMPORT_STUDIO_2.0.sql` una sola vez en Supabase > SQL Editor > Run.
3. Sube los archivos del ZIP al repositorio, conservando carpetas y rutas. Los archivos principales modificados son:
   - `social-studio.html`
   - `jimport-social-studio.js`
   - `scripts/jimport_social.py`
   - `scripts/test_jimport_social.py`
   - `api/social-video.js`
   - `LEEME_SOCIAL.md`
4. Haz commit/push y espera el despliegue de Vercel.
5. Abre `/social-studio.html`, inicia sesión y comprueba Biblioteca, Calendario, Analíticas y Redes sociales.
6. Ejecuta las pruebas locales descritas abajo antes de activar cualquier publicación.

## Conexión Meta
El panel de estado utiliza `/api/marketing-ai`. La conexión oficial requiere que configures en Vercel las variables privadas que utiliza esa API, como `SOCIAL_ORIGIN`, `SOCIAL_ENCRYPTION_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_VERSION` y `FB_PAGE_ID`. No pongas estos secretos en `config.js`, GitHub público ni los compartas por chat. Meta puede exigir permisos, revisión de app y una cuenta profesional de Instagram enlazada.

TikTok no está conectado a publicación directa. La sección indica su estado de preparación; no simula una integración.

## Agenda y publicaciones
El calendario registra planes editoriales, no ejecuta publicaciones programadas. El flujo de publicación automática existente por GitHub Actions/Make permanece separado y mantiene la aprobación explícita. La publicación directa y programada en redes requiere permisos y configuración de cada plataforma.

## Analíticas
Las páginas públicas de video registran el inicio de reproducción y el clic al producto una vez por sesión de pestaña y video, sin guardar IP ni datos personales. Las métricas empiezan después del despliegue y de ejecutar la migración. No son métricas retroactivas de Instagram/TikTok/Facebook; son eventos medidos en las páginas de video de JIMPORT.

## Verificaciones
- `node --check jimport-social-studio.js`
- `node --check api/social-video.js`
- `python -m unittest discover -s scripts -p 'test_jimport_social.py'`

No se alteran las fichas de producto, los precios del catálogo, stock, reseñas ni las aprobaciones ya existentes.
