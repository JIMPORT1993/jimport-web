@echo off
setlocal
title Preparar componente de firma local JIMPORT
echo Instalar componente gratuito cryptography desde PyPI mediante Python.
echo No se solicita ni se sube tu firma electronica.
py -3 -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 goto python
py -3 -m pip install --user "cryptography>=44,<51" "lxml>=5,<7"
goto end
:python
python -m pip install --user "cryptography>=44,<51" "lxml>=5,<7"
:end
if errorlevel 1 echo Error de instalacion. Revisa Python e Internet.
pause
