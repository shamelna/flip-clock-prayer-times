' Launches the Clock remote server fully hidden (no console window).
' Used by the "ClockRemoteServer" scheduled task / Startup folder copy.
' Path: canonical Documents junction (D:\Windsurf-Data moved to
' D:\junctions\windsurf on 2026-11-26 — Documents path stays stable).
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "C:\Users\eng_a\Documents\Windsurf\Clock"
sh.Run "cmd /c node server.js >> server.log 2>&1", 0, False
