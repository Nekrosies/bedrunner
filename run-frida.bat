@echo off
cd /d "%~dp0"
for /f "usebackq delims=" %%i in (".env") do set "%%i"
set "ADB_EXE=%ADB_DIR%\adb.exe"
%ADB_EXE% shell "su -c 'nohup ./data/local/tmp/frida-server > /dev/null 2>&1 &'"