@echo off
rem Node version only (backend-node): starts it for the old XAMPP test on :8082 (Apache proxy to :5050).
rem The PHP backend needs no start script under Apache (see xampp-test.md, port 8083);
rem for development use backend\start-dev.bat.
cd /d "%~dp0backend-node"
node server.js
pause
