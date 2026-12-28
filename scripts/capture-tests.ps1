# Runs `npm test` in one process (needs less memory) in a real console window and saves a picture of that window to evidence/tests.png.
# Usage: powershell -ExecutionPolicy Bypass -File scripts/capture-tests.ps1
$root = Split-Path $PSScriptRoot
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public class ConsoleCapture {
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int L, T, R, B; }
  delegate bool Callback(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Callback c, IntPtr l);
  [DllImport("user32.dll")] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public static IntPtr Find(string title) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, l) => { var s = new StringBuilder(300); GetWindowText(h, s, 300);
      if (!s.ToString().Contains(title)) return true; found = h; return false; }, IntPtr.Zero);
    return found;
  }
}
'@
[void][ConsoleCapture]::SetProcessDPIAware()
$done = Join-Path $env:TEMP 'campus-npm-test-exit.txt'
Remove-Item $done -ErrorAction SilentlyContinue
$command = "title campus-npm-test & mode con cols=120 lines=66 & ping -n 8 127.0.0.1 >nul & cls & npm test -- --runInBand & call echo %^errorlevel% > `"$done`""
$process = Start-Process conhost.exe -ArgumentList "cmd.exe /k `"$command`"" -WorkingDirectory $root -PassThru
$window = [IntPtr]::Zero
for ($i = 0; $i -lt 30 -and $window -eq [IntPtr]::Zero; $i++) { Start-Sleep -Milliseconds 250; $window = [ConsoleCapture]::Find('campus-npm-test') }
if ($window -eq [IntPtr]::Zero) { throw 'The console window did not appear' }
for ($i = 0; $i -lt 95 -and -not (Test-Path $done); $i++) { Start-Sleep 1 }
[void][ConsoleCapture]::ShowWindow($window, 4) # restore without taking focus
Start-Sleep 1
$exit = (Get-Content $done -ErrorAction SilentlyContinue) -as [int]
$rect = New-Object ConsoleCapture+Rect
[void][ConsoleCapture]::GetWindowRect($window, [ref]$rect)
$image = New-Object Drawing.Bitmap ($rect.R - $rect.L), ($rect.B - $rect.T)
$graphics = [Drawing.Graphics]::FromImage($image)
$dc = $graphics.GetHdc()
[void][ConsoleCapture]::PrintWindow($window, $dc, 2)
$graphics.ReleaseHdc($dc)
$image.Save((Join-Path $root 'evidence\tests.png'))
Get-CimInstance Win32_Process -Filter "ParentProcessId=$($process.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }
Stop-Process -Id $process.Id -ErrorAction SilentlyContinue
"npm test exited with $exit"
