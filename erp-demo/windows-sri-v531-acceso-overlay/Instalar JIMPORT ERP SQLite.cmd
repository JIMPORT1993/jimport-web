@echo off
setlocal
title Instalar JIMPORT ERP SQLite DEMO
set "DEST=%LOCALAPPDATA%\JIMPORT ERP DEMO\SRIV531App"
py -3 -c "import sys,sqlite3; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 goto install
python -c "import sys,sqlite3; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 goto install
echo Instala Python 3.10 o superior, gratuito, desde:
echo https://www.python.org/downloads/windows/
echo Marca Add Python to PATH y ejecuta este instalador de nuevo.
pause
exit /b 1
:install
if not exist "%DEST%" mkdir "%DEST%"
for %%F in ("server.py" "checkout.py" "roles.py" "portal.html" "sri5.py" "sri5.html" "Abrir certificacion SRI.cmd" "fiscal.py" "Restablecer admin DEMO.cmd" "sri_certificacion.py" "Preparar firma local.cmd" "index.html" "jimport.ico" "Abrir JIMPORT ERP SQLite.cmd" "LEEME.txt") do (
 copy /Y "%~dp0%%~F" "%DEST%\%%~F" >nul
 if errorlevel 1 goto fail
)
powershell -NoProfile -Command "$w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'JIMPORT ERP V5.3.1 DEMO.lnk')); $s.TargetPath=Join-Path $env:DEST 'Abrir JIMPORT ERP SQLite.cmd'; $s.WorkingDirectory=$env:DEST; $s.IconLocation=(Join-Path $env:DEST 'jimport.ico')+',0'; $s.Save()"
echo Instalado. Cierra la version anterior antes de abrir SQLite.
echo Si no aparece el acceso directo, abre el programa en %DEST%
pause
exit /b 0
:fail
echo No se pudo copiar el programa. No se modificaron los datos.
pause
exit /b 1
