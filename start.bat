@echo off
cd /d "%~dp0"
echo ===================================================
echo   Alumni Tracking System Baslatiliyor...
echo ===================================================
echo.
echo Tarayiciniz aciliyor: http://localhost:3000
start http://localhost:3000
echo.
node index.js
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [HATA] Sunucu baslatilamadi!
    echo Lutfen Node.js'in yuklu oldugundan emin olun.
    pause
)
