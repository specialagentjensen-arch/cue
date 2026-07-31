@echo off
setlocal
title Cue PWA
cd /d "%~dp0"

set "CUE_PYTHON=C:\Users\najam\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"

if not exist "%CUE_PYTHON%" (
  echo Cue could not find its local Python runtime.
  echo Expected: %CUE_PYTHON%
  echo.
  pause
  exit /b 1
)

echo Cue is running at http://localhost:4173
echo Keep this window open. Press Ctrl+C to stop the server.
echo.
"%CUE_PYTHON%" -m http.server 4173 --bind 127.0.0.1
