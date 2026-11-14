# Usage: powershell -File tools\loop.ps1 -Expected <number of tests>   (the server must already run on port 8098)
param([int]$Expected = 0)
if ($Expected -le 0) { Write-Error "loop.ps1: -Expected <number of tests> is required"; exit 3 }
$want = "SUMMARY ALL PASSED: $Expected of $Expected tests passed"
$sp = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path ([IO.Path]::GetTempPath()) "apogee-loop.log" # outside the repo: a log must never be committed or published
"" | Out-File $log -Encoding utf8
foreach ($m in "no-preference", "reduce") {
  for ($i = 1; $i -le 10; $i++) {
    $free = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    if ($free -lt 750) { # wait once for memory to recover, then stop
      "LOW MEMORY before $m run $i FreeMB $free, waiting 180 s once" | Out-File $log -Append -Encoding utf8
      Start-Sleep -Seconds 180
      $free = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    }
    "=== $m run $i FreeMB $free" | Out-File $log -Append -Encoding utf8
    if ($free -lt 750) { "STOP low memory before $m run $i" | Out-File $log -Append -Encoding utf8; exit 2 }
    $out = node (Join-Path $sp "drive.mjs") $m 8098
    $out | Out-File $log -Append -Encoding utf8
    $summary = ($out | Where-Object { $_ -like "SUMMARY*" })
    if ($summary -cne $want) { "STOP failure at $m run $i (wanted: $want)" | Out-File $log -Append -Encoding utf8; exit 1 }
  }
}
"ALL 20 RUNS PASSED" | Out-File $log -Append -Encoding utf8
