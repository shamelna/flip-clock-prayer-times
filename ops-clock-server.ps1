# Clock Remote server supervisor — driven by the ClockRemoteServer scheduled task.
# ensure  : start server.js only if :8787 isn't already listening (logon + 5-min keep-alive)
# restart : kill the listener and start fresh
# stop    : kill the listener (scheduled task keeps trying to start it back on its next ensure tick)
param([ValidateSet('ensure','restart','stop')][string]$Action = 'ensure')
$ClockDir = 'C:\Users\eng_a\Documents\Windsurf\Clock'
$Port = 8787

function Test-ServerUp { [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) }
function Start-ClockServer { Start-Process -FilePath 'wscript.exe' -ArgumentList "`"$ClockDir\start-server.vbs`"" -WorkingDirectory $ClockDir }
function Stop-ClockServer  { Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }

switch ($Action) {
  'ensure' {
    # give a racing startup copy up to 30s to bind before launching a duplicate
    for ($i = 0; $i -lt 10 -and -not (Test-ServerUp); $i++) { Start-Sleep -Seconds 3 }
    if (Test-ServerUp) { exit 0 }
    Start-ClockServer
    for ($i = 0; $i -lt 10 -and -not (Test-ServerUp); $i++) { Start-Sleep -Seconds 3 }
    if (Test-ServerUp) { exit 0 } else { exit 1 }
  }
  'restart' {
    Stop-ClockServer; Start-Sleep -Seconds 2; Start-ClockServer
    for ($i = 0; $i -lt 10 -and -not (Test-ServerUp); $i++) { Start-Sleep -Seconds 3 }
    if (Test-ServerUp) { exit 0 } else { exit 1 }
  }
  'stop' { Stop-ClockServer; exit 0 }
}
