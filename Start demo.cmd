@echo off
cd /d "%~dp0"
start "" "http://127.0.0.1:4840/"
node tool\serve.mjs dist 4840
pause
