@echo off
setlocal
title JIMPORT ERP SQLite DEMO - Mantener abierta
py -3 -c "import sys,sqlite3; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 goto alternative
py -3 -u "%~dp0server.py"
goto result
:alternative
python -c "import sys,sqlite3; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 goto missing
python -u "%~dp0server.py"
:result
if errorlevel 1 pause
exit /b
:missing
echo Necesitas Python 3.10 o superior: https://www.python.org/downloads/windows/
pause
exit /b 1
