@echo off
title Aetas Imperio LAN party
cd /d "%~dp0"
if not exist node_modules call npm install
node server\lan.js
pause
