@echo off
setlocal
rem 仅对本次进程放行本地脚本，不修改系统执行策略。
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\preview.ps1" %*
