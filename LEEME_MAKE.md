# JIMPORT: publicación orgánica con Make

Este parche sustituye el envío directo a Graph API del paquete Social Catalog
Premium anterior. Conserva el panel admin y el diseño premium; no hace falta
abrir una app de Meta Developers. No reemplaces tu admin.html ni el resto de tu
sitio. No modifica WhatsApp ni su catálogo.

## 1. Terminar Make (escenario inactivo)

- Webhooks > Custom webhook: seleccionar el webhook de JIMPORT y habilitar
  autenticación mediante una clave API exclusiva del webhook.
  Como la URL anterior y una posible clave quedaron expuestas, crea un webhook
  nuevo protegido con una clave aleatoria larga; conserva la misma estructura
  de datos. Sustituye el webhook en el escenario y revoca los accesos antiguos.
  Nunca publiques ni pegues los valores privados en el chat.
- Si necesitas detectar datos otra vez, usa un POST JSON de prueba con
  product_id, title, caption, price, image_url, product_url y test (booleano true).
- Filtro SOLO PRODUCTOS REALES: campo test (prueba), operador booleano igual,
  constante booleana false. No uses el texto "false".
- Facebook Pages > Create a Post with Photos: página JIMPORT; URL de foto
  desde image_url del webhook; leyenda de publicación desde caption.
- Instagram for Business (Facebook login) > Create a photo post: cuenta
  profesional JIMPORT; URL de foto desde image_url y leyenda desde caption.
- Al final: Webhooks > Webhook response (Respuesta de webhook),
  Estado 200, Cuerpo exactamente JIMPORT_PUBLICADO (sin comillas).
  No pongas respuesta anticipada, ni ignores errores de publicación.
- Guarda todo. Verifica que el filtro anteceda a AMBAS redes y que los
  registros de prueba no lleguen a Facebook ni Instagram.
- Revisa la cola: no actives mientras haya registros desconocidos. No borres
  registros reales sin comprobarlos. Los registros de prueba con test=true
  deben quedar bloqueados por el filtro.
- Cuando el flujo y los secretos estén listos, selecciona ejecutar
  inmediatamente al recibir datos y activa Make; no lo dejes cada 15 minutos.
  Mantén desactivada la variable de GitHub hasta finalizar las comprobaciones.

## 2. Instalar archivos en tu repositorio de JIMPORT

1. Si no instalaste la cola anteriormente, ejecuta JIMPORT_SOCIAL.sql en
   Supabase > SQL Editor. Requiere la función de administrador jimport_is_admin
   y tabla products ya existentes. Si ya está instalada, puedes omitir este paso.
2. Reemplaza únicamente scripts/jimport_social.py,
   scripts/test_jimport_social.py y .github/workflows/jimport-social.yml.
   Respeta las rutas y usa la rama predeterminada. El módulo admin que ya
   instalaste sigue funcionando.
3. GitHub > repositorio > Settings > Secrets and variables > Actions >
   New repository secret. Configura:
   - JIMPORT_SUPABASE_URL: URL del proyecto Supabase existente.
   - JIMPORT_SUPABASE_SERVICE_KEY: clave service_role legacy JWT de ese proyecto,
     nunca la clave pública anon. Solo en Secrets.
   - JIMPORT_MAKE_WEBHOOK_URL: URL completa del nuevo webhook privado.
   - JIMPORT_MAKE_WEBHOOK_KEY: clave API específica de ese webhook.
   Estos valores no se colocan en JS, código HTML, archivos públicos ni commits.
4. En Variables deja JIMPORT_SOCIAL_ENABLED en false (o no la crees).
5. En Actions > JIMPORT Social Catalog > Run workflow, conserva "Simular sin
   publicar" marcado. Si hay una ficha en cola y visible, genera un JPEG de
   muestra en Artifacts. Si no, selecciona una ficha real y agrégala a la cola
   desde el admin, luego vuelve a simular. La simulación no llama a Make,
   no sube imágenes y no cambia estados.
6. Después de confirmar usuario, página, foto, leyenda, filtro y cola de Make,
   activa Make en modo inmediato. Cuando estés listo para publicar la ficha
   real más antigua de la cola, pon la variable JIMPORT_SOCIAL_ENABLED=true
   y ejecuta el workflow manualmente SIN simulación. Esto sí publica.
   Comprueba ambos perfiles y el historial de Make/admin.
7. Horarios programados: 09:17, 13:17 y 19:17 Ecuador continental (pueden
   retrasarse). Se procesa como máximo un producto elegible por ejecución.
   No necesitas dejar encendido el PC. Para pausar pon la variable en false
   y desactiva el escenario Make si quieres detener también las entradas externas.

## 3. Seguridad, publicaciones y limitaciones

Cada producto nuevo se encola al crearlo después de instalar SQL. Los anteriores
solo se encolan manualmente. Se toma el precio y la foto actuales del feed
público, y se genera JPEG vertical 1080x1350 con marca JIMPORT. Las publicaciones
antiguas no cambian automáticamente por precio/stock. En Instagram añade la
dirección del catálogo al perfil. No se hacen anuncios de pago.

El trabajador marca conjuntamente ambos canales como en proceso antes de
enviar a Make. Solo una respuesta exacta JIMPORT_PUBLICADO desde el módulo
final confirma que ambas acciones terminaron. Un Accepted normal NO confirma
publicación. Si no llega confirmación, ambos estados quedan en revisión
(o en proceso si se interrumpe el trabajador). El historial de Make y las
páginas son la fuente para comprobar si realmente se publicó. Este flujo
no registra IDs individuales de Meta; registra la confirmación conjunta.

No se reenvía automáticamente una publicación incierta. Si ninguna red llegó
a publicar y ya no hay una ejecución pendiente, puedes reintentar AMBOS canales
en el admin. Si solo una publicó, no reintentes ambos: publica únicamente la
faltante de forma manual y verifica. No dejes tareas de Make incompletas que
luego se puedan repetir mientras reintentas la misma ficha.

El límite de 3 productos/día evita publicar masivamente y reduce consumo.
Comprueba periódicamente las cuotas gratuitas de Make, GitHub Actions y
Supabase; las imágenes generadas consumen almacenamiento. No se garantiza
coste cero si los límites de tus planes se agotan o cambian.
