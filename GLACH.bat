@echo off
rem Doble clic para levantar y administrar GLACH en Windows.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\glach.ps1"
echo.
pause
