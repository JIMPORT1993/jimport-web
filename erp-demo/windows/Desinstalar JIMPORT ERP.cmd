@echo off
setlocal
set "DEST=%LOCALAPPDATA%\JIMPORT ERP DEMO"
echo Este desinstalador elimina solo el ejecutable y su acceso directo.
echo El perfil y los datos locales de prueba se conservan.
echo Cierra el servidor y la ventana del programa antes de continuar.
pause
if exist "%DEST%\JIMPORT ERP DEMO.exe" del "%DEST%\JIMPORT ERP DEMO.exe"
if exist "%DEST%\JIMPORT ERP DEMO.exe" (
  echo El programa sigue abierto. Cierralo e intenta de nuevo.
  pause
  exit /b 1
)
powershell.exe -NoProfile -NonInteractive -Command "$d=[Environment]::GetFolderPath('Desktop'); $p=[IO.Path]::Combine($d,'JIMPORT ERP DEMO.lnk'); if(Test-Path -LiteralPath $p){Remove-Item -LiteralPath $p}"
echo Perfil conservado en %DEST%\Perfil
pause
