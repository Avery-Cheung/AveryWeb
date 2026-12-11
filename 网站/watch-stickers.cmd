@echo off
chcp 65001 >nul
pushd "%~dp0"
python tools\sticker_scan.py --watch
popd
