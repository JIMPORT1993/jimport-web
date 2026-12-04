# JIMPORT — Corrección real de selección múltiple

## Causa localizada
La respuesta de `/api/novus-catalog-search` incluye su propio objeto `product` (solo nombre, marca y modelo). El comparador hacía `report.push({ product: p, ..., ...found })`, por lo que `...found` sobrescribía el objeto JIMPORT original y eliminaba su UUID.

## Corrección
- Se conserva el objeto JIMPORT original al construir cada resultado: `{...found, product: p, ...}`.
- La selección múltiple utiliza el UUID real de JIMPORT y acumula selecciones por producto.
- Se elimina la casilla duplicada: el botón «Seleccionar para procesamiento grupal» es la única acción de selección.
- La selección visual se basa en el lote real y el contador se actualiza desde la lista acumulada.
- Se conserva el mecanismo de investigación, revisión y aprobación final.
- Se aumenta la versión de caché de CSS y JS en `admin.html`.

## Instalación
Reemplaza únicamente `admin.html` y `catalog-match-admin.js` respetando sus rutas. No requiere SQL ni cambios en Supabase.

## Validación
Se validó sintaxis JavaScript y referencias de los archivos. La prueba de llamadas reales a Supabase/NOVUS debe realizarse en el despliegue de Vercel.
