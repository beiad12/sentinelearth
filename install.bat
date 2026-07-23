@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo  SentinelEarth - Install
echo ============================================
echo.

where docker >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Docker Desktop is not installed or not on PATH.
  echo         Download it from https://www.docker.com/products/docker-desktop/
  echo         then re-run this script.
  pause
  exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Docker Desktop does not appear to be running.
  echo         Start Docker Desktop, wait for it to finish starting, then re-run this script.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo Creating backend\.env from the example template...
  copy "backend\.env.example" "backend\.env" >nul
  echo   backend\.env created. Nothing is required to boot the app - USGS/EMSC/NWS/GDACS
  echo   need no key - but you can edit backend\.env later to add optional keys for the
  echo   weather widget, wildfire layer, AI assistant, and push notifications.
  echo.
)

echo Building SentinelEarth containers - this can take several minutes the first time...
echo.
docker compose build
if errorlevel 1 (
  echo.
  echo [ERROR] Build failed - see the error above.
  pause
  exit /b 1
)

echo.
echo ============================================
echo  Install complete. Run run.bat to start SentinelEarth.
echo ============================================
pause
