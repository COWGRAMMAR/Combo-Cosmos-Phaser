@echo off
chcp 65001 >nul
cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-desktop.ps1"

echo.
echo Aplikasi ditutup. Tekan sembarang tombol untuk keluar.
pause >nul
