@echo off
setlocal
title JIMPORT ERP - CERTIFICACION SRI EXCLUSIVA
echo Cierra el programa V5 normal antes de continuar.
echo SOLO AMBIENTE DE PRUEBAS. No emitir comprobantes reales.
echo Se habilitan solicitudes explicitas a celcer.sri.gob.ec.
pause
py -3 -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 goto alt
py -3 -u "%~dp0server.py" --certificacion-sri
goto end
:alt
python -u "%~dp0server.py" --certificacion-sri
:end
pause
