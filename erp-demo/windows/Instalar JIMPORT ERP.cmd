@echo off
setlocal
title JIMPORT ERP - Instalador de prueba
echo JIMPORT ERP DEMO para Windows 10/11
echo Solo datos ficticios. No modifica la tienda real ni factura al SRI.
echo Este instalador no necesita permisos de administrador.
echo.
set "SRC=%~dp0"
set "DEST=%LOCALAPPDATA%\JIMPORT ERP DEMO"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo No se encontro el compilador de .NET Framework 4.x integrado en Windows.
  echo Revisa el archivo LEEME.txt. No se ha instalado nada.
  pause
  exit /b 1
)
if not exist "%SRC%Launcher.cs" goto missing
if not exist "%SRC%index.html" goto missing
if not exist "%SRC%jimport.ico" goto missing
if not exist "%DEST%" mkdir "%DEST%"
if errorlevel 1 goto failed
echo Compilando el programa local con el compilador de Windows...
"%CSC%" /nologo /target:exe /platform:anycpu /optimize+ /reference:System.Windows.Forms.dll /win32icon:"%SRC%jimport.ico" /resource:"%SRC%index.html",Jimport.Index /out:"%DEST%\JIMPORT ERP DEMO.exe" "%SRC%Launcher.cs"
if errorlevel 1 goto failed
copy /y "%SRC%Desinstalar JIMPORT ERP.cmd" "%DEST%\" >nul
if errorlevel 1 goto failed
set "JIMPORT_EXE=%DEST%\JIMPORT ERP DEMO.exe"
powershell.exe -NoProfile -NonInteractive -Command "$w=New-Object -ComObject WScript.Shell; $d=[Environment]::GetFolderPath('Desktop'); $s=$w.CreateShortcut([IO.Path]::Combine($d,'JIMPORT ERP DEMO.lnk')); $s.TargetPath=$env:JIMPORT_EXE; $s.WorkingDirectory=[IO.Path]::GetDirectoryName($env:JIMPORT_EXE); $s.IconLocation=$env:JIMPORT_EXE; $s.Save()"
if errorlevel 1 (
  echo No se pudo crear el acceso directo. El programa esta instalado en:
  echo %JIMPORT_EXE%
) else (
  echo Acceso directo creado en el Escritorio: JIMPORT ERP DEMO.
)
echo Instalacion finalizada. Abriendo programa...
start "" "%JIMPORT_EXE%"
exit /b 0
:missing
echo Extrae el ZIP completo en una carpeta antes de instalar.
pause
exit /b 1
:failed
echo No se pudo completar la instalacion. Si el programa esta abierto, cierralo y reintenta.
pause
exit /b 1
