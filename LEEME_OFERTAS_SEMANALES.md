# Actualización JIMPORT v2
1. Ejecutar JIMPORT_OFERTAS_SEMANALES.sql en Supabase si no se ejecutó antes.
2. Subir los archivos del ZIP a la raíz del repositorio existente, reemplazando los anteriores. No eliminar otros archivos.
3. En administrador, abrir Ofertas de la semana, seleccionar productos, porcentaje y fechas. Cada modalidad tiene precio editable; vacío conserva el base redondeado hacia arriba. El incremento calcula una referencia interna (15 + 25% = 19 redondeado). Solo introducir una referencia pública si corresponde a un precio real comprobable. El porcentaje visible se calcula sobre dicha referencia real. Black Friday tiene prioridad.
4. El portal de Servientrega sigue disponible mediante enlace externo; no requiere API. No se ha probado la conexión en producción.
