@echo off
cd /d "%~dp0"
if not exist frontend\dist\index.html (
  echo Frontend has not been built. See README.md.
  pause
  exit /b 1
)
if exist .venv\Scripts\python.exe (
  .venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8782 --no-access-log
) else if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" (
  "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8782 --no-access-log
) else (
  python -m uvicorn backend.main:app --host 127.0.0.1 --port 8782 --no-access-log
)
pause
