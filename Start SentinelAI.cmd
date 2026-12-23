@echo off
cd /d "%~dp0"
node -e "require('node:sqlite')" 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or newer and try again.
  pause
  exit /b 1
)
set PORT=4317
node launch.mjs
if errorlevel 1 pause
