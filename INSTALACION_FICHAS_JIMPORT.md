# Fichas de producto JIMPORT

## Instalación en la tienda existente

1. Despliega el contenido de este repositorio en el proyecto actual de Vercel.
2. Ejecuta el archivo adjunto `INSTALAR_FICHAS_JIMPORT.sql` completo una vez en el SQL Editor de la base actual de Supabase.
3. Abre una ficha pública y verifica la descripción, la tarjeta técnica y la consulta por WhatsApp.

El SQL identifica 104 registros por UUID. Si falta alguno o cambió su marca o modelo, se cancela la transacción completa. La instalación solo escribe la descripción y los bloques visuales de esos productos. Se puede ejecutar de nuevo con el mismo resultado. No requiere editar fichas en el administrador.

El repositorio incluye los scripts históricos de la tienda para referencia. Para esta instalación solo se usa el SQL adjunto.

## Alcance verificado

- 104 descripciones personalizadas y 104 tarjetas técnicas WebP de 1440 × 900.
- Se conservaron las URL fotográficas del catálogo. El visor deduplica URL y equivalencias conocidas. Se excluyeron del paquete 224 archivos candidatos de una preparación anterior porque carecían de acreditación de uso comercial.
- Se conservaron 59 copias históricas que corresponden a fotos existentes en el catálogo y respaldan rutas heredadas. Su presencia no acredita derechos comerciales.
- El informe adjunto incluye cada UUID, fuentes, discrepancias y el resultado de la comparación fotográfica disponible. Una distancia de imagen es una medida de similitud, no una verificación visual de variante o de derechos.
- En una base PostgreSQL local se probó la instalación repetida y la cancelación ante una referencia no coincidente. No se ejecutó el instalador en la base de producción.
