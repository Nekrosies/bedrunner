@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0download-frida-server.ps1" %*
if errorlevel 1 (
    echo.
    echo Download failed. Get it manually from https://github.com/frida/frida/releases
    pause
    exit /b 1
)
