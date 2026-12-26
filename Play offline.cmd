@echo off
title Aetas Imperio
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (node offline\serve.mjs) else (powershell -NoProfile -ExecutionPolicy Bypass -File offline\serve.ps1)
pause
