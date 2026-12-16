@echo off
setlocal
echo Solo JIMPORT DEMO V5.3.1. Restablece admin a 12345. Cierra el servidor y las ventanas antes de continuar.
pause
py -3 -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 goto alt
py -3 "%~dp0server.py" --reset-admin-demo
goto end
:alt
python "%~dp0server.py" --reset-admin-demo
:end
pause
