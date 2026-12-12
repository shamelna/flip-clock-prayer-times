# Query Windows SMTC (System Media Transport Controls) for now-playing info.
# Outputs compact JSON: {"title","artist","status","app"} or {"status":"none"}.
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) {
  $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); return $t.Result }
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$ses = $mgr.GetCurrentSession()
if (-not $ses) { '{"status":"none"}'; exit }
$mp = Await ($ses.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
$pb = $ses.GetPlaybackInfo()
$obj = [ordered]@{
  title  = [string]$mp.Title
  artist = [string]$mp.Artist
  status = [string]$pb.PlaybackStatus    # Playing / Paused / Stopped
  app    = [string]$ses.SourceAppUserModelId
}
$obj | ConvertTo-Json -Compress
