@echo off
setlocal enabledelayedexpansion

title HackGrade - Launcher
echo ===================================================================
echo                     HACKGRADE LAUNCHER
echo          AI-Assisted Hackathon PPT Triage System
echo ===================================================================
echo.

:: 1. Check Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python is not found in PATH. Please install Python 3.10+
    pause
    exit /b 1
)
echo [OK] Python detected.

:: 2. Check Node / npm
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js/npm is not found in PATH. Please install Node.js 18+
    pause
    exit /b 1
)
echo [OK] Node/npm detected.

:: 3. Setup .env if missing
if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] Creating .env from .env.example...
        copy .env.example .env >nul
        echo [INFO] .env created. Remember to add your GEMINI_API_KEY and Supabase keys.
    )
)

:: 4. Install backend dependencies
echo.
echo [INFO] Checking Python dependencies...
python -m pip install -q -r backend/requirements.txt
if %errorlevel% neq 0 (
    echo [WARNING] Some python dependencies failed to install. Continuing...
) else (
    echo [OK] Python dependencies ready.
)

:: 5. Install frontend dependencies
if not exist "frontend\node_modules" (
    echo.
    echo [INFO] Installing frontend dependencies (first time only)...
    cd frontend
    call npm install
    cd ..
    echo [OK] Frontend dependencies installed.
)

:: 6. Launch Backend in new window
echo.
echo [INFO] Starting FastAPI Backend on http://localhost:8000...
start "HackGrade Backend (FastAPI)" cmd /k "title HackGrade Backend && python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000"

:: 7. Launch Frontend in new window
echo [INFO] Starting Next.js Frontend on http://localhost:3000...
start "HackGrade Frontend (Next.js)" cmd /k "title HackGrade Frontend && cd frontend && npm run dev"

echo.
echo ===================================================================
echo                HACKGRADE SERVICES RUNNING
echo ===================================================================
echo   - Frontend:      http://localhost:3000
echo   - Backend API:   http://localhost:8000
echo   - API Docs:      http://localhost:8000/docs
echo   - Health Check:  http://localhost:8000/health
echo ===================================================================
echo.
echo Press any key to exit this launcher window (services will stay running).
pause >nul
