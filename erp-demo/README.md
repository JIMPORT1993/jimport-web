# JIMPORT ERP — entorno de demostración

**No fusionar con main, no introducir datos reales, no activar producción fiscal.**

## Abrir
- Sitio privado de prueba: https://jimport-erp-demo-20261215.vivaciousheath16.chatgpt.site
- En local, abrir `erp-demo/index.html` o servir esa carpeta con `python3 -m http.server 8080 --bind 127.0.0.1`. No hay instalación ni dependencia.
- Todos los registros iniciales son ficticios. Los cambios se guardan en localStorage de este navegador. Exportar JSON desde Respaldos. El respaldo es texto sin cifrar: usar solo datos ficticios.
- Para sincronización demo entre equipos, conectar con el administrador Supabase existente desde Respaldos. Las contraseñas y el token no se conservan en localStorage. Guardar/cargar es manual; se verifica revisión para no pisar copias remotas. El token caduca, volver a iniciar sesión.
- La tabla aislada `public.jimport_erp_demo_v1` se creó en el proyecto jimport-catalogo; no se insertaron registros reales. RLS exige propietario y pertenencia a jimport_admins. No se expone a anon. La migración reproducible está en demo-schema.sql. No repetir sobre el mismo proyecto.

## Funcionalidad y límites
- Inventario: SKU, cantidad, mínimo, costos/precios; entradas y salidas; bloqueo de doble línea que venda más stock del disponible.
- Ventas/compras de múltiples líneas; costo medio de compra, margen bruto, impuesto de prueba editable (no tarifa tributaria); caja en efectivo, transferencias y crédito clasificados en diario.
- Clientes y proveedores, totales vinculados, garantías, órdenes técnicas y estado. CSV de caja y diario, respaldo/restauración JSON.
- Contabilidad demostrativa de partida doble; no es contabilidad legal completa. El saldo inicial y los ajustes manuales de inventario no se contabilizan, el redondeo del costo medio puede generar diferencias; faltan cobros/pagos de crédito, conciliación, cierres, devoluciones, retenciones, notas de crédito, reportes fiscales y controles de concurrencia de producción. No presentar declaraciones con este demo.
- El PDF es una vista imprimible de borrador; el XML interno no es formato fiscal SRI. No hay facturas autorizadas. No hay envío de correos o WhatsApp.
- La demo usa snapshot JSON por administrador, con límite de 2 MB: no es el modelo de producción ni un sistema multiusuario. Se requiere normalización, auditoría y transacciones atómicas en base de datos antes del uso real.

## Integración de producción (pendiente, NO aplicada)
El catálogo real tiene public.products (UUID, name, brand, model, price, stock textual, active); public.jimport_inventory_private (product_id, quantity, min_quantity, landed_cost); public.jimport_sales (product_id, sale_reference, quantity, unit_price, unit_cost, customer_label, created_by).
Usar esos UUID como referencias y ese inventario privado como fuente, no inventar segunda fuente de stock. Confirmar primero convenciones existentes y hacer prueba en proyecto separado. Operaciones de venta necesitan RPC transaccional invoker con permisos, bloqueo de filas, idempotencia, precios y costos del servidor, un ledger inmutable, y actualizar stock comercial desde cantidad conforme a las reglas de la tienda. Jamás exponer costos privados, clientes o documentos a anon. Política de privacidad y conservación conforme a LOPDP; roles separados y backups cifrados con prueba de restauración. Mantener fuera del Git y del navegador firma, contraseñas y claves secretas.
No hay cambios a las tablas reales ni a index.html de la tienda.

## SRI Ecuador (certificación, no producción)
Ficha vigente verificada en la página oficial el 15/12/2026: esquema off-line 2.34, julio 2026. https://www.sri.gob.ec/facturacion-electronica
- Validar RUC, establecimiento, punto de emisión, numeración y habilitación; obligaciones y régimen con contador.
- Generar XML conforme a versión/XSD oficial aplicable, clave de acceso y módulo 11, códigos de IVA e impuestos vigentes, formas de pago, identificación. Asegurar validación XSD, firma XAdES-BES y certificado digital vigente de entidad autorizada.
- El adaptador independiente sri_certificacion.py utiliza solo host celcer.sri.gob.ec, TLS verificado y sin redirecciones. No incluye firma ni generador XML fiscal. Comprueba ambiente, clave y presencia de elementos de firma; NO verifica criptográficamente la firma ni conformidad XSD. Requiere un XML firmado y validado de forma independiente. No usar el XML interno de la web.
- Por defecto no transmite. Para preparar solicitud: `python3 sri_certificacion.py recepcion archivo_validado_firmado.xml`. Para consulta local: `python3 sri_certificacion.py autorizacion CLAVE_DE_CERTIFICACION`.
- Únicamente después de habilitación y validación independiente se puede autorizar explícitamente una transmisión de CERTIFICACIÓN por `--enviar-certificacion --respuesta archivo_nuevo.xml`. No ejecutes este paso con datos reales de clientes. Mantener originales y respuestas fuera del repositorio. RECIBIDA no es AUTORIZADO; comprobar autorización y ambiente; manejar rechazos, reintentos idempotentes y conservación de XML/RIDE. No hay ruta operativa de producción.
- Pruebas ejecutadas sin red: python3 -m unittest -v test_sri.py. No se realizó ninguna solicitud real al SRI. No se dispone de certificado del contribuyente ni de un XML fiscal firmado; falta prueba integral.
- Firma electrónica suele tener costo. No se contrató software, intermediario, dominio, ni plan de hosting. Cloudflare Pages/Workers con activos estáticos es una alternativa de plan gratuito para uso empresarial sujeto a límites y términos. Vercel Hobby solo no comercial: no se usa como nueva solución de producción.

Referencias: ficha 2.34 https://www.sri.gob.ec/o/sri-portlet-biblioteca-alfresco-internet/descargar/f8d9bb36-5632-4f96-b463-b9265b55338c/FICHA%20TE%CC%81CNICA%20COMPROBANTES%20ELECTRO%CC%81NICOS%20ESQUEMA%20OFFLINE%20Versio%CC%81n%202.34.pdf
