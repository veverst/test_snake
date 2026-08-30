@echo off
chcp 65001 >nul
title SERPENTINE — сборка .exe
cd /d "%~dp0"
echo.
echo =====================================================
echo   SERPENTINE — автоматическая сборка Windows .exe
echo =====================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Node.js не найден!
  echo.
  echo Скачайте и установите версию LTS с https://nodejs.org,
  echo затем запустите этот файл заново.
  echo.
  pause
  exit /b 1
)

echo [1/5] Установка зависимостей проекта...
call npm install
if errorlevel 1 goto :error

echo.
echo [2/5] Сборка игры (папка dist)...
call npm run build
if errorlevel 1 goto :error

echo.
echo [3/5] Генерация иконки приложения...
call node scripts/make-icon.cjs
if errorlevel 1 goto :error

echo.
echo [4/5] Установка Electron и electron-builder
echo       (первый раз качается около 200 МБ — это нормально)...
call npm install --save-dev electron electron-builder
if errorlevel 1 goto :error

echo.
echo [5/5] Упаковка .exe...
call npx electron-builder --win --x64
if errorlevel 1 goto :error

echo.
echo =====================================================
echo   ГОТОВО! Файлы появились в папке release\
echo   - SERPENTINE-Setup-1.0.0.exe     (установщик)
echo   - SERPENTINE-1.0.0-Portable.exe  (портативная версия)
echo =====================================================
echo.
pause
exit /b 0

:error
echo.
echo [СБОЙ] Ошибка на шаге выше — прокрутите текст ошибки наверх.
echo.
pause
exit /b 1
