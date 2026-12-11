@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo ================================================
echo  拾遗·广绣数字馆 - 手机模拟器演示环境
echo ================================================
node scripts\demo-emulator.mjs %1
echo.
echo 窗口保持打开状态, 关闭本窗口不影响模拟器。
pause
