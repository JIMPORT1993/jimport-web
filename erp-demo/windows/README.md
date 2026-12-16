# JIMPORT ERP Windows (demo)

El ZIP instalable se entrega en ChatGPT Library. Esta carpeta contiene fuentes. Para reconstruir el paquete en Windows, copia `../index.html` a esta carpeta y decodifica el icono con `certutil -decode jimport.ico.base64 jimport.ico`. Ejecuta `Instalar JIMPORT ERP.cmd` para compilar localmente con .NET Framework 4.x. Para reproducir las pruebas de dos clientes simulados, ejecuta `node test-sync.cjs` después de copiar index.html. No introducir datos reales. Lee LEEME.txt.

No se desplegó ni se fusionó la rama main. La aplicación web privada y Windows usan exclusivamente jimport_erp_demo_v1, con revisiones condicionales, y no escriben tablas productivas. El ejecutable no se ha compilado ni probado en Windows en esta sesión.
