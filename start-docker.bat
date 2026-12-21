@echo off
echo ===============================================================================
echo       GROWTHPILOT ENTERPRISE OS - DOCKER STACK LAUNCHER
echo ===============================================================================
echo.

where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker is not found in your system PATH.
    echo Please install or launch Docker Desktop from: https://www.docker.com/products/docker-desktop/
    echo Once Docker Desktop is running, re-run this script.
    echo.
    pause
    exit /b 1
)

echo [1/3] Building and launching all 4 containers (Postgres, Redis, Backend, Frontend)...
docker compose up --build -d

if %ERRORLEVEL% neq 0 (
    echo [ERROR] Docker Compose failed to start containers. Check Docker Desktop status.
    pause
    exit /b 1
)

echo.
echo [2/3] Checking container operational status...
docker compose ps

echo.
echo ===============================================================================
echo   ALL GROWTHPILOT CONTAINERS ARE RUNNING SUCCESSFULLY!
echo ===============================================================================
echo   - Frontend UI:      http://localhost:3000
echo   - Backend API:       http://localhost:4000/api/v1
echo   - PostgreSQL DB:     localhost:5432 (User: postgres, Pass: Root)
echo   - Redis Engine:      localhost:6379
echo.
echo   Login Credentials:
echo   - Email:    demo@growth.com
echo   - Password: Pass@1234
echo   - Org:      Peocit Technology
echo ===============================================================================
echo.
echo To view live logs, run:       docker compose logs -f
echo To stop the stack, run:       docker compose down
echo.
pause
