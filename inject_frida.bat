@echo off
for /f "usebackq delims=" %%i in (".env") do set "%%i"
echo 当前adb地址为 %ADB_DIR%
set "ADB_EXE=%ADB_DIR%\adb.exe"
%ADB_EXE% push frida-server /data/local/tmp/frida-server
%ADB_EXE% shell "su -c 'chmod 755 /data/local/tmp/frida-server'"
