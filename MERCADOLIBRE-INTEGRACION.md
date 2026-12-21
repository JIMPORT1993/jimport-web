# JIMPORT - Mercado Libre Ecuador
Fase previa a aprobación. Panel de administración aislado, lectura de catálogo activo, fotos y cantidades privadas sin costos; borradores temporales exportables; inicio OAuth con PKCE y state; token cifrado en cookie HttpOnly y renovación secuencial de sesión; validación oficial sin publicar. Nunca cambia tablas del catálogo ni ERP.
## Activar conexión
Una vez aprobada la app 5123576616998167, registrar su Client Secret directamente en Vercel como Secret de producción: JIMPORT_ML_CLIENT_SECRET. No enviar por chat ni Git. Redeploy. Redirect registrado: https://jimport-web.vercel.app/api/mercadolibre/callback. Requiere autorización code, refresh, PKCE. El estado de la conexión se conserva solo en el navegador; no es un servicio programado.
## Pendiente antes de publicar
Comprobar el flujo de autorización real, modalidad de User Products habilitada para la cuenta, atributos/categorías, costos y requisitos comerciales; implementar persistencia aislada de identificadores de publicaciones, protección contra duplicados y control de concurrencia. La publicación está deliberadamente bloqueada; no hay sincronización automática. El validador no crea publicaciones. No configurar notificaciones antes de disponer de un receptor verificado.
Prueba local: node scripts/test-mercadolibre.cjs (HTTP simulado).
