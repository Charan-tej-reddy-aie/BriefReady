@echo off
cd /d "%~dp0"
echo This optional test uses only three fictional project requests.
echo It sends no real client data, uses no model tools, and saves no API key.
echo Confirm that your sponsor credits are active before continuing.
set /p CONFIRM=Type YES to make up to three hosted model requests: 
if /I not "%CONFIRM%"=="YES" exit /b 0
if exist .venv\Scripts\python.exe (
  .venv\Scripts\python.exe -m scripts.adaption_eval --run
) else if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" (
  "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" -m scripts.adaption_eval --run
) else (
  python -m scripts.adaption_eval --run
)
pause
