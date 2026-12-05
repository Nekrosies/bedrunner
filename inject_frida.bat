@echo off
setlocal
cd /d "%~dp0"
if exist ".env" (
    for /f "usebackq delims=" %%i in (".env") do set "%%i"
)
set "ADB_EXE=%ADB_DIR%\adb.exe"
if not exist "%ADB_EXE%" (
    echo [!] adb.exe not found. Set ADB_DIR in .env
    exit /b 1
)
if not exist "frida-server" (
    echo [*] frida-server not found, downloading...
    call "%~dp0download-frida-server.bat"
    if errorlevel 1 exit /b 1
)
"%ADB_EXE%" push frida-server /data/local/tmp/frida-server
"%ADB_EXE%" shell "su -c 'chmod 755 /data/local/tmp/frida-server'"