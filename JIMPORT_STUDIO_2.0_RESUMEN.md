# JIMPORT Studio 2.0 — resumen de cambios

La nueva versión amplía `/social-studio.html` con:
- Creative Studio: prompt libre, selección de 1 o 3 alternativas, formato 4:5 / 9:16 / 1:1 y enfoque de campaña.
- Regla fija de flyers sin precios en la vista previa manual, prompt de ChatGPT y flyer automático del flujo GitHub Actions. La aprobación exige confirmar que la imagen importada no contiene precios.
- Biblioteca privada de flyers en Supabase para recuperar diseños desde otras computadoras.
- Calendario editorial para planificar productos, canales, formatos y fechas; no publica automáticamente.
- Analíticas de vistas y clics en páginas públicas de videos, deduplicadas por sesión.
- Estado de conexión Meta mediante la API existente.

## Instalación obligatoria
1. Ejecuta `JIMPORT_STUDIO_2.0.sql` en Supabase una sola vez.
2. Sube los archivos actualizados al repositorio, manteniendo rutas.
3. Espera el despliegue de Vercel.
4. Inicia sesión en `/social-studio.html` y prueba las secciones nuevas.

La aprobación de publicaciones sigue siendo manual. El calendario es una agenda editorial y no una tarea de publicación automática. Facebook/Instagram requieren configuración oficial de Meta. TikTok no tiene publicación directa en esta versión.

Los precios del catálogo y las comprobaciones internas de precio antes de publicar no se modifican.
