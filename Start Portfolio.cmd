@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(parseInt(process.versions.node) >= 24 ? 0 : 1)" 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or later from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node scripts\portable.mjs
if errorlevel 1 pause
