@echo off
cd /d "%~dp0\..\.."
where node >nul 2>nul || (echo Node.js 20 or newer required. & pause & exit /b 1)
echo Open http://127.0.0.1:8080/experimental/v5/ once the server is listening.
set "OPEN=0"
set "PORT=8080"
node tools\serve.mjs
pause
