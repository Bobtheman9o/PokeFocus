@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" goto setup
if not exist "build\main.cjs" goto compile
if not exist "dist\index.html" goto compile
:launch
start "" "node_modules\electron\dist\electron.exe" .
exit /b
:setup
echo Preparing PokeFocus for the first time. Please stay online.
call npm.cmd ci || goto failed
node -e "require('electron')" || goto failed
:compile
call npm.cmd run build || goto failed
goto launch
:failed
echo PokeFocus could not start. Please share this window with your developer.
pause
