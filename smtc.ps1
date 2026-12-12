# Send transport commands to the active Windows media session via SMTC
# (GlobalSystemMediaTransportControlsSession) — routes to whatever app owns
# playback (Edge, Spotify, etc.) regardless of keyboard focus, unlike SendKeys.
# Usage: smtc.ps1 -Action playpause|play|pause|stop|next|prev
# Exit 0 = delivered, 2 = no media session, 3 = unknown action/error.
param([Parameter(Mandatory=$true)][string]$Action)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]

function Await($op, $t) {
    $m = $asTaskGeneric.MakeGenericMethod($t)
    $task = $m.Invoke($null, @($op))
    $task.Wait(-1) | Out-Null
    return $task.Result
}

$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) `
    ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$session = $mgr.GetCurrentSession()
if (-not $session) { exit 2 }

function Call($names) {
    $t = $session.GetType()
    foreach ($n in $names) {
        $m = $t.GetMethod($n)
        if ($m) {
            $op = $m.Invoke($session, @())
            Await $op ([bool]) | Out-Null
            return $true
        }
    }
    return $false
}

$ok = switch ($Action) {
    'playpause' { Call @('TryTogglePlayPauseAsync','TryPlayPauseAsync') }
    'play'      { Call @('TryPlayAsync') }
    'pause'     { Call @('TryPauseAsync') }
    'stop'      { Call @('TryStopAsync') }
    'next'      { Call @('TryNextAsync','TrySkipNextAsync') }
    'prev'      { Call @('TryPreviousAsync','TrySkipPreviousAsync') }
    default     { exit 3 }
}
if (-not $ok) { exit 3 }
exit 0
