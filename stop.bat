@echo off
cd /d "%~dp0"
echo Stopping SentinelEarth containers...
docker compose down
echo Stopped. Your database data is preserved (Docker volume) for next time.
pause
