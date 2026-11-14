$sp = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path ([IO.Path]::GetTempPath()) "apogee-loop.log" # outside the repo: a log must never be committed or published
"" | Out-File $log -Encoding utf8
foreach ($m in "no-preference", "reduce") {
  for ($i = 1; $i -le 10; $i++) {
    $free = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    "=== $m run $i FreeMB $free" | Out-File $log -Append -Encoding utf8
    if ($free -lt 1024) { "STOP low memory before $m run $i" | Out-File $log -Append -Encoding utf8; exit 2 }
    $out = node (Join-Path $sp "drive.mjs") $m 8098
    $out | Out-File $log -Append -Encoding utf8
    $summary = ($out | Where-Object { $_ -like "SUMMARY*" })
    if ($summary -notmatch '^SUMMARY ALL PASSED: (\d+) of \1 tests passed$') { "STOP failure at $m run $i" | Out-File $log -Append -Encoding utf8; exit 1 }
  }
}
"ALL 20 RUNS PASSED" | Out-File $log -Append -Encoding utf8
