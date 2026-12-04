# JIMPORT SMART CATALOG MATCH

## Qué incorpora
- Escanea los productos que el administrador ya carga desde Supabase.
- Busca candidatos públicos en NOVUS (Shopify) por marca + modelo/SKU y marca + nombre.
- Muestra hasta cuatro candidatos con miniatura, enlace, puntaje y razones de coincidencia.
- Permite abrir el producto JIMPORT y lanzar la investigación existente de Product Intelligence con el enlace NOVUS elegido.
- La investigación existente recupera descripción/metadatos e imágenes candidatas; el administrador revisa y aplica manualmente.
- Exporta el resultado de comparación a CSV y permite pausar el proceso.

## Instalación
Reemplazar `admin.html` y `admin.js` en la raíz. Añadir `catalog-match-admin.js` y `catalog-match-admin.css` en la raíz y `api/novus-catalog-search.js` en la carpeta `api/`.

No requiere SQL ni nuevas tablas. Usa la sesión autenticada existente de Supabase para autorizar las consultas. No requiere GEMINI_API_KEY para buscar candidatos.

## Flujo
1. Iniciar sesión en el administrador y esperar que cargue el catálogo.
2. Ir a **JIMPORT SMART CATALOG MATCH**.
3. Pulsar **Buscar coincidencias en NOVUS**.
4. Revisar nombre, modelo, fotografía y puntaje de los candidatos.
5. Pulsar **Usar esta coincidencia** para abrir el producto y lanzar Product Intelligence con la URL NOVUS.
6. Revisar la información e imágenes devueltas. Seleccionar imágenes solo si se cuenta con autorización comercial.
7. Aplicar la descripción y guardar el producto con el botón normal.

## Límites
- El buscador utiliza nombre, marca y modelo/SKU; las miniaturas permiten comparar visualmente, pero no realiza reconocimiento visual automático de la fotografía de JIMPORT.
- Las coincidencias no son confirmaciones: un puntaje alto no sustituye revisar variante, referencia y especificaciones.
- No se actualiza ningún producto automáticamente. El administrador decide qué aplicar y guarda manualmente.
- No se modifican precio, precio mayorista, inventario, stock, campañas, promociones, UUID ni fotografías existentes.
- La consulta depende de que el buscador público de NOVUS responda. Si NOVUS cambia su endpoint o limita solicitudes, se mostrarán errores en el resultado.
- No se descargan ni re-alojan imágenes; se muestran candidatas de NOVUS para revisión. El uso comercial requiere autorización.

## Validación realizada
- `node --check` para `admin.js`, `catalog-match-admin.js` y `api/novus-catalog-search.js`.
- Revisión de referencias de los nuevos elementos HTML y rutas.
- No se pudo ejecutar la consulta real al endpoint Shopify desde el entorno de construcción, por limitación de resolución DNS. La primera prueba real será al desplegar en Vercel.
