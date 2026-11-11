@echo off
rem Double-click to start the HousingCast dashboard on this computer (Windows; D-050).
rem It runs scripts\serve_dashboard.py, which opens the dashboard in your browser and keeps
rem everything on this computer. Close this window (or press Ctrl+C) to stop it.
cd /d "%~dp0"
set "PY="
py -3 -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && set "PY=py -3"
if not defined PY python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && set "PY=python"
if not defined PY (
  echo HousingCast needs Python 3.8 or newer.
  echo Install it from https://www.python.org/downloads/ , then double-click this file again.
  pause
  exit /b 1
)
%PY% scripts\serve_dashboard.py
if errorlevel 1 pause
