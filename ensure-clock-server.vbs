' Runs the ops-clock-server.ps1 ensure action fully hidden (no console flash).
' Registered as the ClockRemoteServer scheduled task action.
Set sh = CreateObject("WScript.Shell")
sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -File ""C:\Users\eng_a\Documents\Windsurf\Clock\ops-clock-server.ps1"" -Action ensure", 0, False
