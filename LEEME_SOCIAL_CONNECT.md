# JIMPORT Studio · conexión Meta (Facebook + Instagram)

Esta actualización mantiene el flujo OAuth de servidor. No solicita ni almacena contraseñas de Facebook en el navegador. Los tokens se cifran en Supabase y solo el servidor los puede leer.

## Valores exactos de la aplicación JIMPORT

- App ID: `1133279702866358`
- Página de Facebook: `1340417849165925`
- Dominio de la app (Meta > Configuración básica > Dominios de la app): `jimport-web.vercel.app`
- `SOCIAL_ORIGIN` en Vercel / Production: `https://jimport-web.vercel.app`
- URL de retorno OAuth (Meta > Facebook Login > Configuración > URI de redireccionamiento OAuth válidos): `https://jimport-web.vercel.app/api/marketing-ai`

No añadas `https://` ni rutas al campo **Dominios de la app**. En cambio, en **URI de redireccionamiento OAuth válidos** pega la URL completa, incluido `/api/marketing-ai`.

## Enlaces directos

- Configuración básica de esta app: https://developers.facebook.com/apps/1133279702866358/settings/basic/
- Configuración de Facebook Login: https://developers.facebook.com/apps/1133279702866358/fb-login/settings/
- Panel de Meta Developers: https://developers.facebook.com/apps/

## Variables privadas que revisa JIMPORT Studio

En Vercel > jimport-web > Settings > Environment Variables > Production:

| Variable | Valor / regla |
|---|---|
| `SOCIAL_ORIGIN` | `https://jimport-web.vercel.app` |
| `META_APP_ID` | `1133279702866358` |
| `META_APP_SECRET` | App Secret de Meta (no compartir) |
| `META_GRAPH_VERSION` | Versión Graph API habilitada en tu app, formato `vNN.0` |
| `FB_PAGE_ID` | `1340417849165925` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave service_role del proyecto, secreta |
| `SOCIAL_ENCRYPTION_KEY` | 64 caracteres hexadecimales aleatorios; conservarla estable |

La pantalla Redes sociales de JIMPORT Studio ahora muestra qué variables faltan, el dominio y la URL de retorno calculada. No sustituyas `META_APP_ID` por el identificador de una configuración de inicio de sesión. El App ID es `1133279702866358`.

## Comprobaciones de Meta necesarias

1. En Configuración básica, agrega `jimport-web.vercel.app` en **Dominios de la app** y guarda.
2. En la configuración de Facebook Login que utiliza la app, agrega `https://jimport-web.vercel.app/api/marketing-ai` en **URI de redireccionamiento OAuth válidos** y guarda.
3. En los casos de uso/permisos, mantén el acceso necesario para leer las páginas y publicar contenido: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`.
4. La cuenta de Instagram debe ser profesional (Empresa o Creador) y estar vinculada a la misma página de Facebook indicada arriba. El perfil de Facebook que autoriza debe tener acceso suficiente a esa página.
5. Si la app está en modo Desarrollo, el perfil que autoriza debe figurar como administrador, desarrollador o tester de la app. Para autorizar a otros usuarios o publicar ampliamente, Meta puede exigir modo Live, revisión de permisos y verificaciones adicionales.

## Después de actualizar el proyecto

1. Sube el ZIP actualizado al repositorio GitHub que alimenta Vercel, conservando la carpeta raíz del proyecto.
2. Espera el despliegue `Ready` de Vercel.
3. Abre `https://jimport-web.vercel.app/social-studio.html`, inicia sesión como administrador y entra en **Redes sociales**.
4. Pulsa **Comprobar conexión**. La pantalla mostrará el dominio, la URL OAuth y cualquier variable privada que falte.
5. Cuando el dominio y la URL estén guardados en Meta, pulsa **Conectar Facebook e Instagram** y acepta los permisos.
6. JIMPORT regresará a `social-studio.html`, no al administrador general. Comprueba que aparezca la página correcta y que Instagram figure conectado si está enlazado a ella.

## SQL

La tabla de credenciales cifradas usada por el endpoint está definida en `marketing-ai.sql`. Si ya ejecutaste ese archivo anteriormente y la tabla `jimport_social_connection` existe, no lo ejecutes de nuevo por esta actualización. Si JIMPORT muestra que no puede leer esa tabla, ejecuta `marketing-ai.sql` una sola vez en Supabase SQL Editor.

## Seguridad y límites

- No compartas `META_APP_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, tokens ni `SOCIAL_ENCRYPTION_KEY` por chat o GitHub.
- No cambies `SOCIAL_ENCRYPTION_KEY` después de guardar una conexión; si se pierde, habrá que desconectar y autorizar otra vez.
- El ZIP no puede modificar por sí solo el campo **Dominios de la app** ni los permisos del panel de Meta. Esa autorización pertenece a Meta y requiere guardar los dos valores exactos indicados arriba.
- La disponibilidad de permisos no garantiza que Meta haya aprobado la app para todos los usuarios. La publicación real debe probarse con una publicación controlada.
