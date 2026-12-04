# Importador asistido de productos Amazon para JIMPORT

## Uso
1. Publica el repositorio actualizado en Vercel.
2. Entra al administrador y edita o crea un producto.
3. Pega un enlace HTTPS directo a un producto de Amazon (por ejemplo `/dp/ASIN`).
4. Pulsa **Generar ficha**. La herramienta recupera los metadatos públicos disponibles y genera una propuesta en español con Gemini si la clave `GEMINI_API_KEY` ya está configurada.
5. Revisa la vista previa. **Aplicar texto y datos** rellena nombre, marca, modelo y descripción en el formulario; no guarda automáticamente.
6. Si tienes autorización comercial para usar imágenes, marca la casilla y selecciona las imágenes que quieres añadir. Se guardan como URLs de referencia, no se descargan ni re-alojan.
7. Revisa el formulario y pulsa **Guardar producto**.

## Seguridad y límites
- El endpoint exige una sesión Supabase válida de administrador.
- Solo acepta dominios Amazon conocidos y rutas directas de producto.
- No elude CAPTCHA, login, bloqueos, ni límites de Amazon. Amazon puede no entregar metadatos; en ese caso la herramienta lo informa.
- La IA no debe inventar especificaciones ausentes. Verifica siempre modelo, variante, compatibilidad, potencia y contenido de caja.
- Las imágenes de Amazon pueden estar protegidas por derechos y condiciones de uso. No se descargan ni publican automáticamente. Incorpóralas únicamente si JIMPORT tiene licencia o autorización comercial. Para una automatización de imágenes a escala, usar fuentes oficiales del fabricante o Amazon Product Advertising API conforme a sus condiciones.
- Generar y previsualizar no modifica la base de datos. Solo el botón **Guardar producto** del formulario existente persiste los cambios.
- No se modifican precios, inventario, promociones ni identificadores.
