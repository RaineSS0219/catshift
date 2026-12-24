# 重新產生 CatShift.scr 和 CatShiftNow.exe（改過 src 裡的程式才需要；只改 web 裡的畫面不用重做）
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$csc = Get-Item 'C:\Program Files*\Microsoft Visual Studio\*\*\MSBuild\*\Bin\Roslyn\csc.exe' | Select-Object -Last 1 -ExpandProperty FullName
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$root\CatShift.scr" "/win32manifest:$PSScriptRoot\app.manifest" `
  "/r:$root\Microsoft.Web.WebView2.Core.dll" "/r:$root\Microsoft.Web.WebView2.WinForms.dll" /r:System.Windows.Forms.dll /r:System.Drawing.dll `
  "/resource:$PSScriptRoot\previewA.png,previewA.png" "/resource:$PSScriptRoot\previewB.png,previewB.png" "$PSScriptRoot\CatShift.cs"
if ($LASTEXITCODE) { throw 'csc failed' }
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$root\CatShiftNow.exe" /r:System.Windows.Forms.dll "$PSScriptRoot\Now.cs"   # 快捷鍵用的啟動程式
if ($LASTEXITCODE) { throw 'csc failed' }
Get-Item "$root\CatShift.scr", "$root\CatShiftNow.exe" | Select-Object Name, Length, LastWriteTime
