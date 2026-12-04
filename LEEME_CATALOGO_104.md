# Actualización de catálogo

104 nombres y descripciones reescritos usando el catálogo existente. Dos referencias Anker contrastadas en esta ejecución. Las demás no se presentan como verificadas individualmente. No se incorporaron nuevas fotografías; se conservaron URLs y galerías.

## Instalación
1. Exportar respaldo de products desde Supabase.
2. Ejecutar ACTUALIZAR_CATALOGO_104.sql en SQL Editor. Si un registro cambió desde el CSV original o etapa 3, la transacción completa se cancela. No ejecutar otros SQL históricos.
3. El ZIP conserva el código de etapa 3; si ya está instalado no es necesario reemplazarlo. En caso contrario copiar el contenido al repositorio local, commit y push a una rama de prueba.
4. Comprobar fichas, precios, campañas y administrador antes de publicar.

## Pruebas
104 IDs y todas las columnas salvo name y description idénticas al CSV original. No se ejecutó SQL en Supabase ni prueba visual en navegador. No se modificó código web ni SEO en esta etapa.
