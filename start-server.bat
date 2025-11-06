@echo off
echo SRMS-P Web Application Server
echo =============================
echo.
echo Starting server on http://localhost:5000
echo Press Ctrl+C to stop the server
echo.

REM Pythonがインストールされているか確認
python --version >nul 2>&1
if %errorlevel% equ 0 (
    echo Using Python...
    python -m http.server 5000
) else (
    echo Python not found. Please install Python or use another method.
    echo See README.md for alternatives.
    pause
)

