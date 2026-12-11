@echo off
cd /d "%~dp0"
python plugins\album-covers\plugin.py --watch
pause
