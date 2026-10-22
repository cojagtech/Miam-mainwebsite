@echo off
rem Starts the Mïam admin backend for the XAMPP test (http://localhost:8082/admin/ via Apache).
rem Start Apache from the XAMPP Control Panel first. Close this window to stop the backend.
cd /d "%~dp0backend"
node server.js
pause
