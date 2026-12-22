# Control de publicaciones de la campaña IA

En el administrador, **Verificar publicados y pendientes** consulta los IDs de los envíos de la campaña IA actual contra las listas de publicaciones de la página de Facebook y la cuenta de Instagram conectadas. Muestra estados separados por producto y red. Las fichas de galerías con varias partes muestran el número de partes en cada estado.

- Publicado: Meta devuelve el ID registrado.
- Pendiente: no existe una reserva en esta campaña.
- No encontrado: Meta devolvió una lista completa sin el ID de un envío confirmado que tiene al menos cinco minutos de antigüedad.
- Por verificar: envío sin confirmación, recién creado, lectura incompleta o permiso insuficiente. Nunca se habilita automáticamente.

**Habilitar eliminadas verificadas** requiere confirmar la eliminación manual, vuelve a comprobar Meta y archiva las referencias de los envíos ausentes antes de liberar únicamente esos registros. No elimina publicaciones en Meta. Luego se puede pulsar **Publicar todo con IA / continuar pendientes**. El historial antiguo y los textos IA guardados se conservan. Si Meta no permite completar la lectura, se mantiene el registro para evitar duplicados.

Pruebas: `node scripts/test-social-ai-tracking.cjs` y `node scripts/test-catalog-social-bulk.cjs`. Las llamadas a Meta se simulan; la conexión real se verifica al pulsar el botón en un administrador autenticado.
