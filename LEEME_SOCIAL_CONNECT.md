# JIMPORT Studio — conexión Meta (Facebook e Instagram)

Esta integración usa **Facebook Login** para autorizar una página de Facebook y la cuenta profesional de Instagram vinculada a esa página. No usa el flujo independiente «Instagram Login / inicio de sesión unificado».

## Dirección de retorno OAuth

Configura exactamente esta URI en los ajustes de Facebook Login de la app Meta:

`https://jimport-web.vercel.app/api/marketing-ai`

El dominio de la app debe incluir `jimport-web.vercel.app` y la URL del sitio web es `https://jimport-web.vercel.app/`.

Después de autorizar, el callback devuelve al usuario a `https://jimport-web.vercel.app/social-studio.html` y muestra el resultado.

## Variables privadas de Vercel

En el proyecto `jimport-web` → Settings → Environment Variables → Production:

| Variable | Valor / requisito |
|---|---|
| `SOCIAL_ORIGIN` | `https://jimport-web.vercel.app` (sin barra final) |
| `META_APP_ID` | ID numérico de la app JIMPORT STUDIO |
| `META_APP_SECRET` | App Secret de esa misma app; solo servidor |
| `META_GRAPH_VERSION` | Versión Graph API habilitada para la app, formato `vNN.N` |
| `FB_PAGE_ID` | ID numérico de la página Jimport Tecnología Premium |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave `service_role` del proyecto Supabase; solo servidor |
| `SOCIAL_ENCRYPTION_KEY` | 64 caracteres hexadecimales aleatorios (32 bytes) |

Genera `SOCIAL_ENCRYPTION_KEY` localmente en PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString('x2') })
```

Nunca publiques `META_APP_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` ni `SOCIAL_ENCRYPTION_KEY` en GitHub, `config.js`, el navegador, capturas o chats. No uses variables públicas para estos secretos.

Después de cambiar variables en Vercel, crea un nuevo despliegue de Production.

## Configuración de Meta

1. En Meta Developers, abre la app **JIMPORT STUDIO**.
2. En Configuración básica, agrega `jimport-web.vercel.app` a Dominios de la app y configura la URL del sitio web indicada arriba.
3. Configura Facebook Login / Facebook Login for Business para web y registra la URI de retorno OAuth exactamente como aparece arriba.
4. Configura Instagram API con Facebook Login y los permisos `instagram_basic` e `instagram_content_publish`.
5. Para la página de Facebook, solicita `pages_show_list`, `pages_read_engagement` y `pages_manage_posts`.
6. Durante las pruebas, mantén la app en Desarrollo y usa una cuenta personal con rol autorizado en la app y permisos sobre la página.
7. La cuenta de Instagram debe ser profesional y estar vinculada a la página cuyo ID está configurado en `FB_PAGE_ID`.

Los permisos avanzados y el modo Live pueden requerir revisión de Meta. El código no puede activar una app restringida ni conceder permisos que Meta no haya aprobado.

## Supabase

La API guarda la conexión OAuth cifrada en `public.jimport_social_connection` y el historial de publicaciones en `public.jimport_marketing_posts`.

`marketing-ai.sql` crea estas tablas y políticas. `JIMPORT_AI_IMAGE_CATALOG.sql` también incluye la tabla de conexión y el historial de publicaciones. **No ejecutes ambos scripts a ciegas ni repitas migraciones ya aplicadas.** Si las tablas ya existen y el módulo funciona, no ejecutes SQL adicional. Si faltan, revisa el esquema actual antes de aplicar una migración.

La tabla `jimport_social_connection` debe tener RLS habilitado, sin permisos para `anon` ni `authenticated`, y acceso solo para `service_role`.

## Diagnóstico y prueba

1. Abre `https://jimport-web.vercel.app/social-studio.html` e inicia sesión como administrador.
2. Pulsa **Comprobar Meta**. El panel muestra App ID, dominio, URI OAuth y nombres de variables faltantes, sin revelar valores secretos.
3. Pulsa **Conectar Meta** y autoriza la página correcta.
4. El callback devuelve a JIMPORT Studio. Facebook se mostrará conectado si la página fue autorizada. Instagram se mostrará conectado solo si Meta devuelve una cuenta profesional vinculada.
5. Haz una prueba únicamente con una publicación revisada y aprobada. La aprobación sigue siendo manual y cada red se publica por separado.

## Seguridad y límites

- OAuth usa `state` aleatorio, cookie `HttpOnly`, `Secure`, `SameSite=Lax` y cifrado AES-256-GCM para guardar el token.
- La página se selecciona por el ID configurado; no se publicará en una página distinta.
- No se reintentan automáticamente publicaciones con resultado incierto: revisa primero la red social.
- TikTok, WhatsApp Business, YouTube, Threads, Pinterest y Marketplace mantienen sus flujos manuales; no se consideran conectados por mostrar un enlace.
- No se ha certificado una publicación real hasta completar una autorización válida y una prueba desde la cuenta de JIMPORT.
