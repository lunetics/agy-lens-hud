@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "ENTRY=%SCRIPT_DIR%..\scripts\statusline.mjs"

if defined AGY_LENS_HUD_NODE (
  "%AGY_LENS_HUD_NODE%" "%ENTRY%" %*
  exit /b %ERRORLEVEL%
)
if defined AGY_LENS_NODE (
  "%AGY_LENS_NODE%" "%ENTRY%" %*
  exit /b %ERRORLEVEL%
)

where node >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  node "%ENTRY%" %*
  exit /b %ERRORLEVEL%
)

set "AGY_NODE=%APPDATA%\Antigravity\bin\agy-node.exe"
if exist "%AGY_NODE%" (
  "%AGY_NODE%" "%ENTRY%" %*
  exit /b %ERRORLEVEL%
)

if "%~1"=="" (
  echo.
  exit /b 0
)
echo agy-lens-hud: Node.js 18+ not found. Install Node.js or set AGY_LENS_HUD_NODE. 1>&2
exit /b 127
