@echo off
rem Local development server for the PHP admin backend (XAMPP's PHP).
rem Start MySQL in the XAMPP Control Panel first, then double-click this file.
rem Admin: http://localhost:5000/admin/   Health: http://localhost:5000/api/v1/health
rem Stop with Ctrl+C or by closing this window.
cd /d "%~dp0"
C:\xampp\php\php.exe -S localhost:5000 dev-router.php
pause
