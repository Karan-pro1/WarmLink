@echo off
cd /d "%~dp0"
call npm ci || goto end
start "" http://127.0.0.1:3000
call npm start
:end
pause
