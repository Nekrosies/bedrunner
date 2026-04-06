@echo off
for /f "usebackq delims=" %%i in (".env") do set "%%i"
set "ADB_EXE=%ADB_DIR%\adb.exe"
%ADB_EXE% shell "su -c './data/local/tmp/frida-server'"