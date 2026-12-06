# Actualización JIMPORT Studio · Meta OAuth

## Cambios incluidos

- El callback OAuth vuelve a `social-studio.html` y muestra el resultado de la autorización.
- La API devuelve diagnóstico seguro de las variables necesarias, el dominio de la aplicación y la URL exacta de retorno. Nunca devuelve App Secret ni tokens.
- El panel Redes sociales muestra los valores que deben coincidir con Meta y Vercel, con enlaces directos a los ajustes de la aplicación.
- El botón de conexión comprueba las variables, el origen y la tabla de credenciales antes de abrir Meta.
- Se añade una guía con los dos campos de Meta que provocaban el error de dominio.
- Se conserva el resto del catálogo, panel, campañas, fichas, imágenes, biblioteca, cola y base de datos.

## Archivos modificados / añadidos

- `api/marketing-ai.js`
- `social-studio.html`
- `jimport-social-studio.js`
- `LEEME_SOCIAL_CONNECT.md`
- `META_CONFIGURACION_FINAL.md`
- `ACTUALIZACION_META_2026-12-06.md`

## Pruebas ejecutadas

- Sintaxis de todos los archivos JavaScript: correcta.
- 11 pruebas existentes de la cola social: correctas.
- Prueba simulada del endpoint de diagnóstico: correcta.
- Prueba simulada del retorno OAuth a Social Studio: correcta.
- Comprobación de IDs duplicados en `social-studio.html`: ninguno.

No se realizó una publicación real ni una autorización real en Meta porque eso requiere la app, la cuenta y los permisos del propietario.

## Paso externo que no puede automatizar un ZIP

Meta debe autorizar el dominio `jimport-web.vercel.app` en **Dominios de la app** y la URL `https://jimport-web.vercel.app/api/marketing-ai` en **URI de redireccionamiento OAuth válidos**. La actualización muestra esos valores dentro de JIMPORT Studio, pero solo el administrador de la aplicación puede guardarlos en Meta Developers.
