@echo off
rem GV5 Analytics: liga a demonstracao com dados simulados.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ferramentas\iniciar_demonstracao.ps1"
rem Codigo 1: o PowerShell nao conseguiu rodar o script (o script ja pausa nos erros dele)
if %errorlevel% equ 1 pause
