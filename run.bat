@echo off
setlocal
cd /d "%~dp0"

where docker >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Docker Desktop is not installed. Run install.bat first.
  pause
  exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Docker Desktop does not appear to be running. Start it and try again.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  echo [ERROR] backend\.env not found - run install.bat first.
  pause
  exit /b 1
)

echo ============================================
echo  Starting SentinelEarth
echo    Backend API:      http://localhost:3000/api/v1
echo    Swagger docs:     http://localhost:3000/api/v1/docs
echo    Admin dashboard:  http://localhost:5173
echo ============================================
echo  Press Ctrl+C to stop.
echo.

docker compose up
