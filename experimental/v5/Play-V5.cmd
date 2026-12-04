@echo off
cd /d "%~dp0\..\.."
where node >nul 2>nul || (echo Node.js 20 or newer required. & exit /b 1)
node experimental\v5\launch.mjs %*
exit /b %errorlevel%
