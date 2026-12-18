@echo off
setlocal
title Attractor - Character Board
cd /d "%~dp0" || exit /b 1

where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Node.js and npm are required. Install Node.js and run this file again.
  pause
  exit /b 1
)

if not exist "node_modules\.bin\vite.cmd" goto install
if not exist "node_modules\sortablejs\package.json" goto install
goto run

:install
call npm.cmd ci
if errorlevel 1 goto failed

:run
call npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort --open /characters.html
if errorlevel 1 goto failed
exit /b 0

:failed
echo Could not start the character board. See the error above.
pause
exit /b 1
