# Adds 192.168.0.96 as a secondary static IP on Wi-Fi 3 alongside the DHCP lease.
# -SkipAsSource keeps outbound traffic on the DHCP address; inbound services
# (the :8787 clock server) answer on .96 again so existing bookmarks/profiles work.
New-NetIPAddress -InterfaceAlias "Wi-Fi 3" -IPAddress 192.168.0.96 -PrefixLength 24 -SkipAsSource $true
Write-Host "Added 192.168.0.96 to Wi-Fi 3 (alias). You can close this window."
Start-Sleep -Seconds 5
