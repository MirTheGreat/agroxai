@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title AgroXAI - Local Server

set "PORT=8765"
set "BIND=127.0.0.1"
if /i "%~1"=="lan" set "BIND=0.0.0.0"
set "URL=http://127.0.0.1:%PORT%/"

rem 1) Server already running? Just open the site.
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%URL%' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
  echo AgroXAI server is already running. Opening %URL%
  start "" "%URL%"
  exit /b 0
)

rem 2) Find a real Python 3 (this rejects the Microsoft Store stub)
set "PY="
python -c "import sys" >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY (
  py -3 -c "import sys" >nul 2>nul
  if not errorlevel 1 set "PY=py -3"
)
if not defined PY (
  echo.
  echo [ERROR] Python 3 was not found on this computer.
  echo Install it from https://www.python.org/downloads/ and tick "Add Python to PATH".
  echo Then run start.bat again.
  echo.
  pause
  exit /b 1
)

rem 3) Open the browser after the server has had time to start
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 1200; Start-Process '%URL%'"

echo ============================================================
echo   AgroXAI local server
echo   URL: %URL%
if /i "%~1"=="lan" (
  echo   LAN mode: other devices on the same Wi-Fi can open http://YOUR-PC-IP:%PORT%/
  for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do echo   LAN address: http://%%a:%PORT%/
)
echo   Keep this window OPEN while using the site.
echo   Close this window or press Ctrl+C to stop the server.
echo ============================================================
echo.
%PY% -m http.server %PORT% --bind %BIND%

if errorlevel 1 (
  echo.
  echo The server stopped with an error. Is another program using port %PORT%?
  pause
)
endlocal
