# JIMPORT Studio — actualización Meta OAuth

**Fecha:** 6 de diciembre de 2026  
**Objetivo:** corregir el diagnóstico de conexión, devolver el flujo OAuth a JIMPORT Studio y dejar identificados los valores exactos que Meta debe aceptar.

## Qué corrige esta actualización

- El panel «Comprobar Meta» muestra qué variables privadas faltan en Vercel, el App ID detectado, el dominio y la URI OAuth exacta.
- El botón «Conectar Meta» comprueba la configuración antes de abrir Facebook.
- El callback OAuth vuelve a `social-studio.html`, no a `admin.html`.
- Si Meta no encuentra la página o no detecta Instagram profesional, el panel explica el motivo sin mostrar tokens ni secretos.
- Se mantiene la publicación manualmente aprobada por separado para Facebook e Instagram.
- No modifica productos, precios, inventario, imágenes del catálogo, usuarios ni credenciales existentes.

## Archivos incluidos

Extrae el ZIP sobre la carpeta raíz del repositorio `jimport-web`, conservando las rutas. Solo se actualizan estos archivos:

- `api/marketing-ai.js`
- `jimport-ai-image-catalog.js`
- `social-studio.html`
- `LEEME_SOCIAL_CONNECT.md`

No reemplaces el resto del proyecto.

## Valores de JIMPORT identificados en las capturas

Usa estos valores en la aplicación que aparece como **JIMPORT STUDIO**:

| Campo | Valor correcto |
|---|---|
| Meta App ID (`META_APP_ID`) | `1133279702866358` |
| Facebook Page ID (`FB_PAGE_ID`) | `1340417849165925` |
| Dominio de la app | `jimport-web.vercel.app` |
| Origen (`SOCIAL_ORIGIN`) | `https://jimport-web.vercel.app` |
| URI de retorno OAuth | `https://jimport-web.vercel.app/api/marketing-ai` |
| Graph API (`META_GRAPH_VERSION`) | `v27.0` |

**No confundas el App ID con el identificador de configuración.** En las capturas también aparece `3066168210385057`, que es un identificador de configuración de inicio de sesión, no el App ID. No lo pongas en `META_APP_ID`.

Si el dominio de producción de Vercel cambia, actualiza `SOCIAL_ORIGIN`, el dominio de la app y la URI de retorno para que coincidan exactamente.

## Una sola configuración en Meta

La implementación de este proyecto usa **Instagram API con Facebook Login**, porque necesita autorizar la página de Facebook y la cuenta profesional de Instagram vinculada a esa página. No usa el flujo «Instagram API con Instagram Login / inicio de sesión unificado».

En Meta Developers, dentro de la app **JIMPORT STUDIO**:

1. En **Configuración de la app → Básica**, agrega `jimport-web.vercel.app` en **Dominios de la app** y guarda.
2. En **Plataformas**, agrega **Sitio web** si Meta lo solicita y coloca `https://jimport-web.vercel.app/` como URL del sitio.
3. En **Casos de uso / Productos**, configura **Facebook Login for Business** o la variante **Facebook Login** que permite autorizar páginas. En sus ajustes de OAuth, activa el inicio de sesión web/cliente si aparece y agrega esta URI, exactamente:
   `https://jimport-web.vercel.app/api/marketing-ai`
4. Para Instagram, selecciona la configuración de **Instagram API con Facebook Login** y los permisos `instagram_basic` e `instagram_content_publish`. Para Facebook, autoriza `pages_show_list`, `pages_read_engagement` y `pages_manage_posts`.
5. Mantén la app en modo Desarrollo mientras pruebas y asegúrate de que la cuenta personal que inicia sesión tenga un rol en la app (administrador, desarrollador o tester). La misma cuenta debe tener acceso a la página y permiso para crear contenido.
6. Comprueba que la cuenta de Instagram sea **profesional** y esté vinculada a la página de Facebook cuyo ID es `1340417849165925`.

El error «El dominio de esta URL no está incluido en los dominios de la app» se corrige en **Dominios de la app** y en **URI de redireccionamiento OAuth válidos**. Un ZIP no puede cambiar esos campos de tu cuenta de Meta.

## Variables privadas de Vercel

En el proyecto `jimport-web` → **Settings → Environment Variables**, configura en **Production**:

| Variable | Valor |
|---|---|
| `SOCIAL_ORIGIN` | `https://jimport-web.vercel.app` |
| `META_APP_ID` | `1133279702866358` |
| `META_APP_SECRET` | App Secret de la app JIMPORT STUDIO en Meta Developers |
| `META_GRAPH_VERSION` | `v27.0` |
| `FB_PAGE_ID` | `1340417849165925` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta `service_role` del proyecto Supabase; no uses la clave publishable/anon |
| `SOCIAL_ENCRYPTION_KEY` | 64 caracteres hexadecimales generados localmente |

Para generar `SOCIAL_ENCRYPTION_KEY` en Windows PowerShell, ejecuta este bloque localmente y copia el resultado en Vercel:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString('x2') })
```

No pongas `META_APP_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` ni `SOCIAL_ENCRYPTION_KEY` en archivos del sitio, GitHub, capturas o chats. No los incluyas en `config.js`.

Después de guardar cambios en Vercel, crea un nuevo despliegue de Production. No hace falta crear variables `FB_PAGE_TOKEN` ni `IG_ACCESS_TOKEN`: el flujo OAuth guarda el token de página cifrado en Supabase.

## Supabase: una sola migración

`JIMPORT_AI_IMAGE_CATALOG.sql` ya crea las tablas de campañas, historial de publicaciones, conexión Meta cifrada y buckets requeridos por esta función.

- Si ya ejecutaste `JIMPORT_AI_IMAGE_CATALOG.sql` y el módulo de campañas funciona, **no vuelvas a ejecutarlo**.
- Si nunca lo ejecutaste, ejecútalo una sola vez en Supabase → SQL Editor.
- No necesitas ejecutar por separado `marketing-ai.sql`; su tabla de conexión e historial ya están incluidas en `JIMPORT_AI_IMAGE_CATALOG.sql`.

## Prueba final

1. Abre `https://jimport-web.vercel.app/social-studio.html` e inicia sesión como administrador.
2. En el bloque **05 / Publicar y seguir**, pulsa **Comprobar Meta**. Ahora mostrará los faltantes y la URI exacta si algo no coincide.
3. Pulsa **Conectar Meta** y autoriza la página de JIMPORT.
4. Al volver a JIMPORT Studio, pulsa **Comprobar Meta**. Facebook debe aparecer conectado. Instagram aparecerá conectado solo si Meta devuelve la cuenta profesional vinculada a esa página.
5. Genera/importa un flyer, guárdalo, revisa que no tenga precios y apruébalo. Solo entonces se habilitará la publicación por canal.

## Límites que no puede resolver el código

- Meta puede mantener la app desactivada, restringida o exigir revisión de permisos. El código no puede levantar una restricción impuesta por Meta.
- En modo Desarrollo solo pueden autorizar la app las personas con un rol permitido.
- Si Instagram no es profesional o no está enlazado a la página correcta, no aparecerá como conectado.
- Esta actualización no publica automáticamente ni omite la aprobación manual del flyer.
- La conexión real no se puede certificar desde el ZIP: depende de los secretos privados, los permisos de Meta y la cuenta que autorice.
