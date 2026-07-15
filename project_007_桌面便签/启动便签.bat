@echo off
title ±„«©∆Ù∂Ø∆˜

echo [1/3] ∆Ù∂Ø◊¿√Ê±„«©...
start "" mshta.exe "%~dp0±„«©.hta"

echo [2/3] µ»¥˝¥∞ø⁄æÕ–˜...
timeout /t 2 /nobreak >nul

echo [3/3] ≥¢ ‘÷√∂•...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$a='±„«©';$c='using System;using System.Runtime.InteropServices;public class W{[DllImport(\"user32.dll\")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int X,int Y,int cx,int cy,uint f);}';Add-Type -TypeDefinition $c;$s=[DateTime]::Now;do{$f=$false;$p=Get-Process mshta -EA 0|Where-Object{$_.MainWindowTitle -eq $a};if($p){[W]::SetWindowPos($p.MainWindowHandle,[IntPtr](-1),0,0,0,0,0x0002 -bor 0x0001);$f=$true}else{Start-Sleep 300}}while((-not$f)-and(([DateTime]::Now-$s).TotalSeconds-lt6));if($f){echo OK}else{echo '-'};Start-Sleep 1"

echo.
echo ±„«©“—∆Ù∂Ø£°
echo.
pause
