@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "ROOT_DIR=%CD%"
set "PYTHONPATH=%ROOT_DIR%"

echo.
echo ========================================================================
echo   AegisChurn Risk ^& Retention Lab -- Portable Viva ^& Demo Launcher
echo   Horus University in Egypt (HUE) - Faculty of AI - IS Department
echo ========================================================================
echo.

:: 1. Verify Python & Node.js exist on PATH
where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python 3.10+ was not found on PATH.
    echo Please install Python from https://www.python.org/downloads/ and check "Add python.exe to PATH".
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js / npm was not found on PATH.
    echo Please install Node.js LTS from https://nodejs.org/ and reopen your terminal.
    pause
    exit /b 1
)

:: 2. Resolve or bootstrap Python environment (works seamlessly on fresh machines)
set "PY_EXE="
if exist "%ROOT_DIR%\.venv\Scripts\python.exe" (
    set "PY_EXE=%ROOT_DIR%\.venv\Scripts\python.exe"
) else (
    python -c "import fastapi, uvicorn, pydantic, joblib, pandas, numpy, sklearn" >nul 2>nul
    if not errorlevel 1 (
        set "PY_EXE=python"
    )
)

if not defined PY_EXE (
    echo [1/6] Setting up isolated Python environment in .venv ...
    python -m venv "%ROOT_DIR%\.venv"
    if errorlevel 1 (
        echo [ERROR] Failed to create Python virtual environment.
        pause
        exit /b 1
    )
    set "PY_EXE=%ROOT_DIR%\.venv\Scripts\python.exe"
    echo       Installing Python ML ^& API packages ...
    "%PY_EXE%" -m pip install --upgrade pip >nul
    "%PY_EXE%" -m pip install -r "%ROOT_DIR%\ml\requirements.txt" -r "%ROOT_DIR%\backend\requirements.txt"
    if errorlevel 1 (
        echo [ERROR] Package installation failed. Check internet access and retry.
        pause
        exit /b 1
    )
) else (
    echo [1/6] Python runtime ready: "%PY_EXE%"
)

:: 3. Ensure both datasets' trained ML artifacts exist
set "NEED_TRAIN=0"
if not exist "%ROOT_DIR%\ml\artifacts\models.joblib" set "NEED_TRAIN=1"
if not exist "%ROOT_DIR%\ml\artifacts\models_portable.json" set "NEED_TRAIN=1"
if not exist "%ROOT_DIR%\ml\artifacts\us_credit\models.joblib" set "NEED_TRAIN=1"
if not exist "%ROOT_DIR%\ml\artifacts\us_credit\models_portable.json" set "NEED_TRAIN=1"

if "%NEED_TRAIN%"=="1" (
    echo [2/6] Training 8 algorithms across EU Bank ^& US Credit datasets ...
    "%PY_EXE%" "%ROOT_DIR%\ml\train_and_export.py" --dataset all
    if errorlevel 1 (
        echo [ERROR] Model training failed. Verify CSV datasets exist cleanly.
        pause
        exit /b 1
    )
) else (
    echo [2/6] Pre-trained ML artifacts verified for both datasets.
)

:: 4. Install frontend dependencies if missing and rebuild dist if missing or stale
echo [3/6] Checking frontend dependencies ^& production bundle ...
pushd "%ROOT_DIR%\frontend"
if not exist "node_modules" (
    echo       Installing Node dependencies ...
    if exist "package-lock.json" (
        call npm ci
    ) else (
        call npm install
    )
    if errorlevel 1 (
        popd
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

set "BUILD_FLAG=%TEMP%\aegis_build_%RANDOM%.tmp"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$dist='dist\index.html'; if(-not (Test-Path $dist)){'BUILD'; exit}; $dt=(Get-Item $dist).LastWriteTimeUtc; $newer=(Get-ChildItem 'src','index.html','package.json','vite.config.ts' -Recurse -File | Where-Object {$_.LastWriteTimeUtc -gt $dt} | Select-Object -First 1); if($newer){'BUILD'}else{'FRESH'}" > "%BUILD_FLAG%"
set /p BUILD_STATE=<"%BUILD_FLAG%"
del /q "%BUILD_FLAG%" >nul 2>nul

if /i "%BUILD_STATE%"=="BUILD" (
    echo       Building optimized frontend production bundle ...
    call npm run build
    if errorlevel 1 (
        popd
        echo [ERROR] Frontend production build failed.
        pause
        exit /b 1
    )
) else (
    echo       Frontend bundle dist\ is up to date.
)
popd

:: 5. Stop any previous AegisChurn servers on 8000/4173 and allocate clean ports
echo [4/6] Resolving conflict-free local ports ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($p in 8000,4173){ Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $proc = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess); if($proc -and ($proc.CommandLine -match 'app\.main:app' -or $proc.CommandLine -match 'vite')){ Stop-Process -Id $proc.ProcessId -Force -ErrorAction SilentlyContinue } } }"

set "PORT_FLAG=%TEMP%\aegis_ports_%RANDOM%.tmp"
powershell -NoProfile -ExecutionPolicy Bypass -Command "function FreePort($start){ for($p=$start;$p -lt ($start+25);$p++){ $used=Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue; if(-not $used){ return $p } }; return $start }; Write-Output ((FreePort 8000).ToString() + ',' + (FreePort 4173).ToString())" > "%PORT_FLAG%"
set /p PORT_PAIR=<"%PORT_FLAG%"
del /q "%PORT_FLAG%" >nul 2>nul

set "API_PORT=8000"
set "UI_PORT=4173"
for /f "tokens=1,2 delims=," %%A in ("%PORT_PAIR%") do (
    if not "%%A"=="" set "API_PORT=%%A"
    if not "%%B"=="" set "UI_PORT=%%B"
)

:: 6. Launch FastAPI backend and wait until healthy
echo [5/6] Starting FastAPI Backend on http://127.0.0.1:%API_PORT% ...
start "AegisChurn API :%API_PORT%" /D "%ROOT_DIR%" "%PY_EXE%" -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port %API_PORT%

powershell -NoProfile -ExecutionPolicy Bypass -Command "$url='http://127.0.0.1:%API_PORT%/api/health'; for($i=0;$i -lt 45;$i++){ try{ $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } }catch{}; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 (
    echo [WARN] Backend took longer than expected to answer /api/health. Continuing launch ...
)

:: 7. Launch Vite preview frontend bound to allocated API port and wait until ready
echo [6/6] Starting Frontend UI on http://127.0.0.1:%UI_PORT% ...
set "VITE_API_TARGET=http://127.0.0.1:%API_PORT%"
start "AegisChurn UI :%UI_PORT%" /D "%ROOT_DIR%\frontend" cmd /c "npm run preview -- --port %UI_PORT% --host 127.0.0.1"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$url='http://127.0.0.1:%UI_PORT%/'; for($i=0;$i -lt 30;$i++){ try{ $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } }catch{}; Start-Sleep -Milliseconds 400 }; exit 0"

start "" "http://127.0.0.1:%UI_PORT%"

echo.
echo ========================================================================
echo   Live UI      : http://127.0.0.1:%UI_PORT%
echo   Backend API  : http://127.0.0.1:%API_PORT%/api/health
echo   Mode         : 100%% Offline Viva Ready (close both server windows to stop)
echo ========================================================================
echo.
endlocal
exit /b 0
