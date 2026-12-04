@echo off
setlocal
cd /d "%~dp0.."

if not exist "deploy\upload.config.bat" (
  echo [ОШИБКА] Скопируйте deploy\upload.config.example.bat → deploy\upload.config.bat и заполните.
  exit /b 1
)

set "GITBASH="
if exist "%ProgramFiles%\Git\bin\bash.exe" set "GITBASH=%ProgramFiles%\Git\bin\bash.exe"
if exist "%ProgramFiles(x86)%\Git\bin\bash.exe" set "GITBASH=%ProgramFiles(x86)%\Git\bin\bash.exe"
if "%GITBASH%"=="" (
  echo [ОШИБКА] Установите Git for Windows.
  exit /b 1
)

set "LOTO_ROOT=%CD%"
"%GITBASH%" -lc "cd \"$(cygpath -u \"$LOTO_ROOT\")\" && bash ./scripts/pack-and-upload.sh"
exit /b %ERRORLEVEL%
