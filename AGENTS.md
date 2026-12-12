# Flip Clock — Project Notes

## Devices

| Name          | Model              | Serial        | WiFi ADB endpoint                    | Last IP       | Notes |
|---------------|--------------------|---------------|--------------------------------------|---------------|-------|
| `living-up`   | Galaxy Tab A SM-T515 (Android 11) | `R52NA0D808E` | `adb-R52NA0D808E-WLQJsP (2)._adb-tls-connect._tcp` (mDNS name may vary — check `adb devices`) | 192.168.0.34 | Paired via Wireless debugging; survives reboots. Back online 2026-10-30 on the 192.168.0.x LAN. Front camera defaults to selfie (button reads "Switch to rear camera"). If screen is off/locked: `input keyevent 224` then `input keyevent 82`. Kiosk clock device. |
| `living-down` | Galaxy Tab A SM-T515 (Android 11) | `R52MA036YFK` | `192.168.0.126:5555` (USB serial `R52MA036YFK` also works) | 192.168.0.126 | LAN is now 192.168.0.x. Wireless debugging is ON again (TLS `adb-R52MA036YFK-102xnl` advertised) AND tcpip 5555 still listening — `adb connect 192.168.0.126:5555` works. Kiosk clock device. **2026-11-18: adbd wedged** — tablet pings, mDNS advertises, but :5555 connects then goes `offline` (protocol handshake dead) and TLS :32941 refuses. Needs physical recovery: reboot, or toggle Wireless debugging off/on, or USB re-plug. |
| `xiaomi-up`   | Mi Box 4 (MIBOX4, `oneday`, Android TV) | `26910280351712` | `192.168.0.78:5555` | 192.168.0.78 | tcpip 5555 always on. Gboard TV; Arabic (Egypt) enabled in Languages (2026-11-16/17). Settings→Keyboard→Gboard Settings→Languages; turn OFF "Use system languages" first. |
| `xiaomi-down` | Mi TV (MiTV-AFKR0, `jaws`, Android TV) | `40152700000620366` | `192.168.0.77:5555` | 192.168.0.77 | tcpip 5555; first connect needs on-TV "Allow USB debugging" OK (done 2026-11-17). Two-panel settings UI — taps don't activate rows, use dpad keyevents (19/20/22/23). Arabic (Egypt) enabled same path as xiaomi-up. Remote app buttons remapped — see "Remote button remapping" below. |
| `ipad-mini3`  | iPad mini 3 WiFi (iPad4,7, MGYE2, A7) — renamed "Clock iPad" | UDID `aa3f1fdcb76ee7c7e808e162d388316d9b3b1a37`, S/N DLXPV721G5V3 | mobdev2 `192.168.0.216` (WiFi-sync ON) or USB | 192.168.0.216 | iOS 12.5.7 (last for this model), no passcode, pairs without Trust prompt. **Battery effectively dead: 1131 cycles, 1015/6274 mAh (~16%)** — "Not Charging" on PC USB (500mA), drains ~450mA plugged in. MUST live on a 10W+ wall charger; control over mobdev2 WiFi then. Debloated 2026-11-30: all user apps + 23 stock apps uninstalled (left: Safari, Settings, Camera, Photos, App Store, WebApp runner). iCloud account still signed in — **never erase (activation-lock risk)**. See "iPad control" section. |

## iPad control (ipad-mini3, set up 2026-11-30)

iOS has no ADB — the equivalent stack is **usbmuxd + pymobiledevice3**:

- **usbmuxd:** the "Apple Devices" MS Store app (`winget install --id 9NP83LWLPZ9K --source msstore`) provides `AppleMobileDeviceProcess.exe` (packaged per-user usbmuxd, no classic service). `winget` alias is broken on this PC — run it by full path: `C:\Program Files\WindowsApps\Microsoft.DesktopAppInstaller_1.29.380.0_x64__8wekyb3d8bbwe\winget.exe`. iDescriptor GUI also installed (`C:\Program Files\iDescriptor`).
- **CLI:** `pip install pymobiledevice3` (Python 3.14). Key commands:
  - `pymobiledevice3 usbmux list` / `lockdown info` — enumerate + device info
  - `diagnostics battery single|monitor` — IORegistry battery (cycle count, raw capacity, amperage)
  - `apps list` — installed apps (NOT `--userspace`; that flag means iOS 17+ tunnels)
  - `mounter mount-developer <dmg> <sig>` — mount DDI; 12.4 (16G73) image in `ddi/` works on 12.5.7 (no 12.5 DDI exists; `auto-mount` fails). Mount does not survive reboot.
  - `developer screenshot <out.png>` — needs DDI mounted (screenshotr)
  - `power-assertion` — hold PreventDeviceSleep while USB-connected (kiosk keep-awake; iOS 12 Safari has no wake-lock)
  - `webinspector` (`opened-tabs`, `launch`, `js-shell`, `cdp`) — drive Safari like our adb→CDP trick; needs Settings→Safari→Advanced→Web Inspector ON (manual, one-time)
  - `profile` (`install`, `supervise`, `install-wifi-profile`) — config profiles; `supervise` unlocks silent installs + Single App Mode
  - `syslog live`, `processes`, `afc`, `springboard`, `crash`, `backup2`, `pcap` — all work
- **WiFi-sync (done):** `lockdown set True com.apple.mobile.wireless_lockdown EnableWifiConnections` → advertises `_apple-mobdev2._tcp`; discover with `bonjour mobdev2`, control from ANY pymobiledevice3 command via `--mobdev2` or `--mobdev2-host 192.168.0.216` (works for diagnostics, apps, profiles — everything). So it can sit on a wall charger with zero cables for control.
- **Power problem:** PC USB gives 500mA ("Not Charging"), drains ~450mA plugged in → wall charger required. Control is wireless anyway.
- **Kiosk (iOS 12):** `kiosk-profile.mobileconfig` in repo = `com.apple.webClip.managed` → `http://192.168.0.96:8787/index.html`, FullScreen, icon embedded — pushed 2026-11-30, **pending on-device install** (unsupervised devices always need the tap; `profile supervise` refused — a default cloud config exists and device must be erased first, which is a no-go with iCloud signed in). `supervision-keybag.pem` kept in case of future erase+supervise. Manual checklist to finish kiosk: Settings→General→Profile Downloaded→Install; Settings→Safari→Advanced→Web Inspector + Remote Automation ON; Display&Brightness→Auto-Lock→Never (or hold `power-assertion PreventUserIdleSystemSleep` over WiFi — a guided-access session also overrides auto-lock); Accessibility→Guided Access ON + triple-click Home inside the webapp.
- **Debloat notes:** `apps uninstall` silently removes user apps AND most stock apps on iOS 12 (removed: Mail, Maps, Music, Calendar, Weather, Stocks, News, Podcasts, iBooks, Notes, Reminders, Tips, VoiceMemos, FaceTime, Home, TV/Videos, Contacts, Files, FindMy, iTunesStore, Calculator, Clock, Compass + all user apps). Remaining: Safari, Settings, Camera, Photos, App Store, `com.apple.webapp` (webclip runner — keep!). `developer dvt launch <bundleId>` launches apps remotely (needs DDI mounted).
- **"Waiting…" placeholders:** App Store download-queue placeholders do NOT appear in plain `apps list` — use `apps list --show-placeholders`, then plain `apps uninstall <bundleId>` cancels each one (did 18 on 2026-11-30: Tailscale, Loop, Pinterest, Sled Surfers, Smarters, etc.). Root cause is the signed-in Apple ID's Automatic Downloads — user must toggle Settings→iTunes & App Store→Automatic Downloads→Apps OFF (or sign out) or new purchases keep auto-installing. There is no profile payload for it.
- **index.html is already iOS-12-ready:** has apple-mobile-web-app-capable/title/status-bar metas, no `?.`/`??`/ResizeObserver/post-ES2019 syntax, 100vh fallback before 100dvh. Verified rendering live on iOS 12.5.7 Safari 2026-11-30.
- **Remote driving (iOS 12 reality):** there is NO Remote Automation toggle on iOS 12 — `webinspector launch/shell` fail ("Safari did not start an automation session"). What works: Web Inspector ON → `pymobiledevice3 webinspector cdp --port 9223 --mobdev2` gives a real CDP endpoint → `GET /json` lists `page` targets → `Page.navigate` / `Runtime.evaluate` over the ws URL (same trick as Android WebView CDP). Requires Safari to be relaunched once after toggling (`dvt kill`+`dvt launch com.apple.mobilesafari`) or `/json` stays empty. `developer dvt launch` canNOT launch webclips ("opening web clips is unsupported") — the Flip Clock icon must be tapped by a human once; thereafter its JSContext should be CDP-inspectable.
- **Kiosk state 2026-11-30:** `kiosk-profile.mobileconfig` INSTALLED (com.prayerclock.kiosk active; webclip registered as `com.apple.webapp1`). Store signed out + auto-downloads OFF. Clock page navigated live in Safari tab titled "Flip Clock" via CDP. Pending: Auto-Lock→Never, Guided Access session; iOS 12.5.8 auto-update will unmount the DDI → re-run `mounter mount-developer` over mobdev2 after reboot.
- **CDP bridge babysitting (done):** `server.js` `ensureIosBridge()` runs every 30s — respawns `pymobiledevice3 webinspector cdp --port 9223` (USB transport when cabled, `--mobdev2` when on charger; mobdev2 heartbeat drops every few minutes so USB is preferred) and re-mounts the DDI if unmounted (e.g. after the iOS 12.5.8 auto-update). **Zombie detection:** the shim keeps listening on :9223 after its internal session dies and returns `[]` — health requires ≥1 page target, not just a `/json` response. First failure nudges `lockdown get --mobdev2` (often revives the session without a respawn). Log: `ios-cdp.log`.
- **API integration (done):** `ipad-mini3` is a first-class `/api/dev/` target alongside the Androids — `status`, `buzz`, `reload`, `say`, `voice`, `yt`, `ytstop` all work via the iOS CDP bridge (`evalOn` dispatch); `mute`/`unmute`/`vol` return a clear "not supported on iOS" error (no volume control over Web Inspector). `/api/dev/all/*` fans out to all three. `status` reports `fg` = page URL; 'no inspectable page' means asleep/Safari closed — open the Flip Clock app on-device to re-arm.

## Remote button remapping (xiaomi-down, 2026-11-26)

`/data/local/tmp/keyremap.sh` (source: `keyproxy/keyremap.sh` in repo — write LF endings, push via `adb shell 'cat > ...'` because `adb push` fchown fails) watches `getevent -l /dev/input/event3` ("Xiaomi RC Consumer Control") and launches:

| Remote button | Scancode(s) → keycode | Launches |
|---|---|---|
| Mi/Xiaomi | 399→BUTTON_4(191), 580/150→BUTTON_5(192) | `am start -a com.mitv.gallery.action.SHOW_SCREENSAVER` → Chromecast ambient (`dreamx` DreamActivity, Google Photos/time/weather) |
| Netflix | 240/416→BUTTON_6(193) | YouTube `com.google.android.youtube.tv/...MainActivity` |
| Prime Video | 207→BUTTON_7(194) | Shafak `com.shadeed.shafaktv/com.ibopro.ultra.MainActivity` |

**Why a getevent daemon:** the keycodes are consumed by the WindowManager GlobalKey table (`dumpsys window policy`) which sends a TARGETED `android.intent.action.GLOBAL_BUTTON` broadcast to `com.xiaomi.android.tvsetup.partnercustomizer/.GlobalKeyReceiver` — normal apps can't receive it (receiver-side targetComp; send needs signature `com.google.android.permission.GLOBAL_BUTTON`), and accessibility/Button Mapper never see the keys (consumed pre-dispatch). partnercustomizer's `startAppByLauncherX()` → launcherx `GlobalButtonLaunch_Receiver` is broken on this firmware ("can not handle packageName" for ALL packages) → buttons do nothing by default → daemon has a clean field, no suppression needed.

- Netflix/Prime/mitvplus exist as SYSTEM app stubs (`/product/app/Netflix`, `/system/app/Primevideo`, `/system/priv-app/mitvplus`) — `pm uninstall` can't remove them, can't install same-name proxies (signature check). KEEP them `pm install-existing`'d — that's what stops partnercustomizer's `showAppInGooglePlay` Play-Store fallback.
- The real button→package map: 191/192→`com.mitv.tvhome.mitvplus`, 193→`com.netflix.ninja` (intent `com.netflix.action.NETFLIX_KEY_START`), 194→`com.amazon.amazonvideo.livingroom` (explicit `com.amazon.ignition.IgnitionActivity`), BUTTON_3(190)→routed to launcherx instead.
- Daemon doesn't survive reboot — `server.js` `ensureKeyremap()` (2-min interval) respawns it over adb. `sendevent` injection is SELinux-blocked for shell — physical remote press is the only end-to-end test; `getevent`/`sendevent` won't show `input keyevent` injections.
- Daemon log: `/data/local/tmp/keyremap.log`.
- tvQuickActions (`dev.vodik7.tvquickactions.free`) is installed w/ accessibility enabled but CANNOT remap these buttons (keys never reach it) — don't waste time configuring it.
- App on this TV: `com.spocky.projengmenu` (Projectivy) is the launcher, `com.google.android.apps.tv.launcherx` also present. `net.tawkit`, `org.breezyweather`, `com.esaba.downloader`, `com.shadeed.shafaktv` installed.

## Deploying to a device

App package: `com.prayerclock.flipclock.debug` (debug build), activity `com.prayerclock.flipclock.MainActivity`.

```bash
ADB="C:\Users\eng_a\Android\Sdk\platform-tools\adb.exe"

# Check wireless device is reachable
$ADB devices

# Push a build (target device by -s if several are connected)
$ADB -s <endpoint> install -r "dist\FlipClock_screensaver.apk"

# Relaunch
$ADB -s <endpoint> shell am start -n com.prayerclock.flipclock.debug/com.prayerclock.flipclock.MainActivity
```

## Building the APK

Source of truth for the wrapper: `webapkify/` (Gradle project). Web assets: `index.html` — after editing, copy to BOTH `webapkify/app/src/main/assets/www/index.html` and `dist/web/index.html`, then:

```bash
cd webapkify
JAVA_HOME="C:\\Users\\eng_a\\Android\\jdk-17.0.18+8" "C:\Users\eng_a\Android\Gradle\gradle-8.9\bin\gradle.bat" :app:assembleDebug
cp app\build\outputs\apk\debug\FlipClock-debug.apk ..\dist\FlipClock_screensaver.apk
```

Note: `gradlew.bat` is broken (missing wrapper JAR) — use the Gradle 8.9 install + JDK 17 shown above (default `java` is JDK 25, which breaks the Kotlin DSL compiler).

## Device settings applied to all devices (via ADB)

- `heads_up_notifications_enabled = 0` — no notification pop-ups (revert: set to `1`)
- `notification_bubbles = 0`
- `device_name` set per device (`living-up` / `living-down`)
- App auto-pins itself ~3s after launch (`startLockTask()`); unpin with Back+Recents
- Battery-optimization exemption granted on first launch
- Disabled packages (reversible with `pm enable <pkg>`): wssc.simpleclock, google music/docs/videos/photos/youtube/quicksearchbox, contactkeys, vending, chrome, chromecustomizations, spotify, office hub, skydrive, popupcalculator, samsung notes, easyMover, mapsagent, kidsinstaller, samsungapps (+widget), bixby settings, clockpackage, clockpack, allshare fileshare+mediashare, game.gos, beaconmanager, mcfserver, mcfds, email.provider
- Kept enabled (needed): gms (location), webview, launcher, honeyboard (keyboard for settings modal), systemui, settings

## Monitoring

`monitor-device.sh <adb-endpoint> <name> <hours>` — 60s snapshots (resumed activity, pin state, wakefulness, AC power, battery, process) to `monitor-<name>.log`, filtered logcat to `logcat-<name>.log`, auto-relaunches the clock if the process dies (`>>> RELAUNCHING` marker). Started with `nohup ... &` — dies if the PC sleeps/reboots.

## Camera / streaming

DroidCam (`com.dev47apps.droidcam`, `droidcam.apk` in repo root) is installed on BOTH `living-up` and `living-down` — universal APK with armeabi-v7a (IP Webcam dropped armv7; tablets are 32-bit-only). Permissions CAMERA+RECORD_AUDIO pre-granted via `pm grant` on both.

**Limitation:** DroidCam only streams while its own activity is foreground (background streaming is a Pro feature) — clock and camera can't both be visible. Either/or.

`./camera.sh <device> <on|off|snap>`:
- `on` — force-stops clock (drops pin), launches DroidCam, selects **Front** camera via the icon's "Select Camera" dialog (icon at `input tap 1096 80`, Front option at `245 1010` on 1200×1920)
- `off` — closes DroidCam, relaunches clock (auto-pins ~3s)
- `snap` — pulls one JPEG frame via ffmpeg into `photos/`

Endpoints once running: `http://<ip>:4747/` (web UI with zoom/WB controls), `http://<ip>:4747/video` (raw MJPEG — open directly in browser or VLC). living-up = `192.168.0.34`, living-down = `192.168.0.126`.

Direct Samsung camera photos (no DroidCam): force-stop clock → `am start com.sec.android.app.camera/.Camera` → `input keyevent 27` (shutter) → pull `/sdcard/DCIM/Camera/*.jpg` — front camera via switch icon at `input tap 1830 459`.

## Local server & camera dashboard

`server.js` — zero-dep node server on `0.0.0.0:8787` (`nohup node server.js >server.log 2>&1 &`). Serves the folder statically AND exposes `GET /api/cam/<living-up|living-down>/<on|off|status>` — flips a tablet between kiosk clock and DroidCam (same adb sequence as camera.sh, plus wake/unlock keyevents which are REQUIRED or DroidCam never binds :4747 behind the keyguard). LAN URLs: `http://192.168.0.96:8787/index.html` (clock), `http://192.168.0.96:8787/cameras.html` (both DroidCam streams + per-device flip buttons, auto-reconnecting). PC LAN IP: **192.168.0.96** (DHCP — it was 192.168.0.4 before 2026-11-18; `lanIp()` in server.js resolves it dynamically, don't hardcode).

**Autostart:** `start-server.vbs` (in repo + copied to `shell:startup` as `clock-server.vbs`) launches the server hidden at every logon. It sets cwd to `C:\Users\eng_a\Documents\Windsurf\Clock` — the canonical junction path. Do NOT point it at `D:\Windsurf-Data\Clock` (dead since the 2026-11-26 reorg → `D:\junctions\windsurf\Clock`) — that path change is what silently killed the server after the Nov 28 reboot.

## Tablet Remote PWA (phone control)

`remote.html` + `manifest-remote.json` + `sw-remote.js` — phone PWA to control both clock tablets. Open `http://<PC-IP>:8787/remote.html` on the phone, Add to Home Screen. For hold-to-talk mic (needs secure origin) use `https://<PC-IP>:8788/remote.html` — cert chain in `certs/remote.{key,crt}` signed by local CA `certs/remote-ca.{key,crt}` (SAN: 192.168.0.96 + 192.168.0.4 + 100.94.49.0 + tailscale DNS + localhost). **To stop the phone's "verifying"/cert warning:** install `certs/remote-ca.crt` on the phone once (serve/download via `http://<PC-IP>:8787/certs/remote-ca.crt`; Android: Settings → Security → Install a certificate → CA; then the https URL works with zero warnings). Regenerate both if PC IP changes.

API: `/api/dev/<living-up|living-down|all>/<action>` — `status`, `mute`, `unmute`, `vol` (`?set=0-15` or `?dir=up|down`), `buzz` (`?tone=<id>` — tone list at `GET /api/tones`: beep, siren, doorbell, chime, alarm, ring, blip; default `beep`), `say` (GET ?text= or POST {"text"}), `say` (GET ?text=&voice= or POST {"text","voice"} — edge-tts neural voices, Arabic auto-detected → ar-EG-SalmaNeural, English → en-US-AvaNeural; SAPI WAV fallback if edge-tts fails), `voice` (POST raw audio body → tablet plays it), `yt` (GET ?url= or POST {"url"} — yt-dlp extracts audio to mp3, injected into clock WebView as data URI; works with YouTube/YouTube Music links), `ytstop` (pauses `window.__yt`), `reload`. `voice/` dir holds pushed clips and yt audio; `remote-state.json` remembers pre-mute volumes; `tts.ps1` = Windows SAPI WAV fallback (English only). remote.html "Call someone" buttons send preset Arabic phrases — edit the CALLS map in remote.html. edge-tts 7.3.1 is installed globally (pip).

How it works WITHOUT rebuilding the APK: the debug build's WebView is remote-debuggable — server does `adb forward tcp:<port> localabstract:webview_devtools_remote_<pid>`, GETs `/json`, and sends `Runtime.evaluate` over a hand-rolled WebSocket (CDP). Buzz = WebAudio beeps + white flash overlay + navigator.vibrate attempt (no VIBRATE perm in manifest → beep only). Voice/say = `new Audio('data:<mime>;base64,...')` injected — data URIs are used because the WebView BLOCKS http:// media loads (`usesCleartextTraffic` isn't set in the manifest and defaults to false on targetSdk 28+); files are still saved under `voice/` for replay. `awaitPromise:true` on the eval makes `a.play()` report real success/failure.

Volume on Android 11: `media volume` doesn't exist — use `cmd media_session volume --stream 3 --set N` (0-15). Read current from `dumpsys audio` → `streamVolume:` under `- STREAM_MUSIC:` block (`settings get volume_music_speaker` is stale/unreliable).

## Xiaomi remote button remapping (working, 2026-11-26)

**App:** `remotebridge/` Gradle project → `com.prayerclock.remotebridge` (netflix flavor; the amazon flavor spoofs `com.amazon.amazonvideo.livingroom` but can't install while real Prime exists). Build with the same Gradle 8.9 + JDK 17 combo as webapkify (`:app:assembleNetflixDebug`), APK at `app/build/outputs/apk/netflix/debug/`.

**How it works:** `ForwardService` is an accessibility service with `flagRequestFilterKeyEvents` (needs BOTH `android:accessibilityFlags` AND `android:canRequestFilterKeyEvents` in `forward_service.xml`, plus `info.flags |= FLAG_REQUEST_FILTER_KEY_EVENTS` in `onServiceConnected` on these builds). `onKeyEvent` maps:
- 191/192 (Mi / "Xiaomi TV+") → HTTP GET `http://192.168.0.96:8787/api/dream` → server runs `service call dreams 1` over adb → starts configured screensaver (Google ambient: `com.google.android.apps.tv.dreamx/.service.Backdrop` on .77, `com.google.android.backdrop/.Backdrop` on .78). Falls back to Mi gallery screensaver if server unreachable.
- 193 (Netflix) → YouTube TV; 194 (Prime) → Shafak TV. Key-up/repeat swallowed (return true) so GlobalKey never fires.

Enable: `settings put secure enabled_accessibility_services ...ForwardService` (append, keep other services). **Gotchas that cost hours:**
- `input keyevent`-injected keys do NOT reach `onKeyEvent` (only real remote presses do) — you cannot test interception without the physical remote.
- Android 11 package visibility: `<queries>` entries are REQUIRED in the manifest or `getLeanbackLaunchIntentForPackage` returns null silently (`AppsFilter ... BLOCKED` in logcat).
- Fresh `adb install` leaves app in "stopped" state — manifest receivers get no broadcasts until an activity launches once.
- `service call dreams 1` = `IDreamManager.dream()` — shell-only (WRITE_DREAM_STATE is signature|privileged; run-as confirms denial for app uids).
- `pm disable` on `partnercustomizer/.GlobalKeyReceiver` fails (system uid). GLOBAL_BUTTON broadcast is exclusively consumed by it (`mPriority=10`) — third-party receivers NEVER see Mi button presses.
- The stock buttons are broken on this firmware anyway: GlobalKey's `startAppByLauncherX` fails `isPackageVisableFromAMS` for cold apps (works only if target already running).
- KEYCODE_SLEEP (223) = plain sleep, NOT dream — and the TV drops adb while asleep (reconnect + `input keyevent 224`).

**Also on-device (backup):** `/data/local/tmp/keyremap.sh` — getevent watcher respawned by server.js `ensureKeyremap()` every 2min. It sees NO remote events on event0-4 (remote keys bypass evdev — vendor path), so it's currently inert but harmless; ambient() already updated to `service call dreams 1`.

**Also installed:** `dev.vodik7.tvquickactions.free` (enabled on .77, disabled on .78) — commercial key-remapper, unconfigured.

## Desk Deck (dashboard.html) — merged clock + stream-deck

`dashboard.html` + `dashboard-config.json` — a config-driven desk dashboard in a light Stream-Deck skin (KME light `#e9f0f8` canvas, white tiles, navy ink, blue/steel/red/green/amber icon chips). ES2019-safe (iOS 12 Safari OK — no `?.`/`??`). Load at `http://192.168.0.96:8787/dashboard.html` (PC app window) or `https://192.168.0.96:8789/dashboard.html` on `ipad-mini3` — :8789 exists because a stale remote.html service worker on :8788 hijacks navigations; :8789 is a clean origin.

**Pages**: config supports `pages:[{name,panels:[...]}]` (falls back to flat `panels`). Bottom page dots + horizontal swipe (>70px) switch pages. Two pages configured: "Desk" (clock/prayer/next-meet/now-playing/tasks/media/REC/deck keys) and "Ops" (ops panels/workflows).

**Themes**: `body.light` (KME light) / `body.dark` (navy) — all colors via CSS vars; a `{"theme":true}` button toggles, persisted in `localStorage['deck-theme']` per device.

**Install assets**: `manifest-deck.json` + `icon-deck-{192,512}.png` + `icon-deck-maskable-{192,512}.png` + `apple-touch-icon-deck.png` (PIL-generated navy tile + 6-key grid motif). `deskdeck-profile.mobileconfig` = web clip for `https://192.168.0.96:8789/dashboard.html` — push with `pymobiledevice3 profile install deskdeck-profile.mobileconfig --mobdev2` when the iPad is reachable (or user does Safari Share → Add to Home Screen — metas are in place).

**iOS 12 CSS limits (learned 2026-12-08)**: `ipad-mini3` Safari does NOT support `gap` in flexbox (needs Safari 14.1) — every `display:flex; gap:X` silently collapses to 0px on the device while looking fine on PC (this was the "checkbox overlapping tasks" bug — tick and text touched). All flex spacing in dashboard.html/remote.html/cameras.html uses `> * + *` margin rules instead; grid `gap` DOES work but carries a `grid-gap` fallback anyway. Other iOS 12 limits already handled: no `?.`/`??`, no getUserMedia in web clips, service workers self-unregistered on load. Verify deck changes on-device via the CDP bridge (`Page.captureScreenshot` + `Runtime.evaluate` geometry), not just desktop Playwright.

**Deploying profiles/web clips to ipad-mini3 (learned 2026-12-08)**: `pymobiledevice3 profile install` silently no-ops on this unsupervised iOS 12 device (prints "installing", exits 0, nothing lands even with device unlocked — verified 3x). Working path: copy the `.mobileconfig` into the Clock web root (server serves it) and give the user the `http://192.168.0.96:8787/<name>.mobileconfig` URL — Safari downloads it → Settings → General → Profile → Install. `deck-http.mobileconfig` (web clip → `http://192.168.0.96:8787/dashboard.html`) is the HTTP fallback that bypasses all cert issues — iOS 12 web clips don't support getUserMedia anyway, so HTTPS buys nothing on the deck. HTTPS `:8788`/`:8789` broke 2026-12-08 because certs were regenerated 2026-11-27 (new `Tablet Remote CA`); iOS full-trust is per-cert and the new CA was never toggled in Settings → General → About → Certificate Trust Settings. Firewall rule `Clock Remote (Tailscale+LAN)` must include every listener port (8787/8788/8789) or the iPad gets "server stopped responding" — it was missing 8789 until 2026-12-08.

Panel types: `clock`, `prayer` (Aladhan method=3 MWL + Hijri), `events`, `tasks`, `media` (PC keys; `"hold":true` = press-and-hold repeats for vol ramp; `"state":"muted"` = lit when muted), `buttons`, `status` (`ops/*.json`; item `url` makes row a link), `record`, `nextmeet` (countdown key, red + fleet chime at `warnMin`), `nowplaying` (SMTC tile, tap=play/pause).

Button types in `buttons` panels: `cmd` (shell), `media` (media key), `nav` (navigate this device), `dev`+`act`+`params` (calls /api/dev/<dev>/<act>?params — e.g. buzz all clocks), `audio` (plays/stops a served audio file — takbirat.m4a / Azkar.m4a), `action:"away"` (server: sleeps both clock tablets via adb keyevent 26 + locks PC), `tuya` (Smart Life cloud control — see below).

**Smart Life / Tuya (added 2026-12-10)**: `tuya.py` wraps `tinytuya.Cloud(apiRegion='eu')` — creds `TUYA_CLIENT_ID`/`TUYA_CLIENT_SECRET`/`TUYA_API_ENDPOINT` in master .env. Project "Desk Deck Smart Home" (code `p1796902317233qq7xny`, **Central Europe DC** — Australia maps to tuyaeu.com, NOT the Western-America default; wrong DC = empty device list). Smart Life app account linked via Devices → Link App Account → QR scan; 14 devices auto-linked. `tuya.py` modes: default = refresh `ops/smartlife.json` (meaningful DP status only — `switch_*`/`mode`/`pir`/battery etc., noisy `cur_*`/`*_coe` filtered); `--toggle <id> [code]` = read switch DP and invert (deck buttons use this); `--cmd <id> <code> <value>`; `--dps <id>` = DP spec dump. `sendcommand` body MUST be `{'commands':[{code,value}]}` — a bare list gets Tuya error 913. `dash-ops-refresh.py` runs it as the `smartlife` producer; server.js `/api/dash/run` handles `btn.tuya` (`{dev, toggle}` or `{dev, code, value}`) then respawns a snapshot. Device IDs are stable — configured buttons: Fan `bfcd55743b1428262bwunr`, Ring Light `bf73894d8d551fb18c43ma`, Leen Heater `bf35e806f179e3f0d02331`, Fingerbot Plus `bff3d7dvyhq9a5n0`, Heater(fingerbot) `bff2392eb4k9uvio` — all `switch_1` toggles. Categories: `cz`=smart plug, `kg`=fingerbot, `sd`=robot vacuum (SL60D Plus `bffb72237923675f785zok`, momentary `power_go`), `pir`=Mailbox motion `bfcbfe5ee73f24af7bph72` (battery 40%), `wnykq`=IR remotes, `infrared_*`/`sub:true`=virtual IR devices behind HMS06WB3S/Living Upstairs gateways (no live DP status — control only via IR codes, not wired yet).

**ops/*.json convention**: any script writes `{label, updated, items:[{name, value, pct}]}` into `ops/<name>.json` — `/api/dash/data` merges all of them; panels render rows + optional progress bars. `dash-ops-refresh.py` (run by server.js at boot + every 15min) produces `kit` (Kit v4 `X-Kit-Api-Key`, broadcast stats nested under `broadcast.stats`, `open_rate` already a %), `teachable` (developers.teachable.com `apiKey` header — Cloudflare error 1010 blocks non-browser UAs, send a browser UA), `linkedin` (Bearer token + `LINKEDIN_ORG_{KME,KA,AR}` org URNs). Creds load from the master .env by path. Write JSON files `encoding='utf-8'` — Windows default cp1252 mangles em-dashes.

Endpoints added to server.js:
- `GET /api/dash/config`, `GET /api/dash/data`, `GET /api/dash/tasks?due=&status=&limit=`
- `POST /api/dash/task-done` `{id}` — completes via Planner Hub
- `POST /api/dash/run` `{id}` — runs the button's `cmd`/`media`/`action`/`tuya` (allowlist = dashboard-config.json only; `action:"away"` = sleep clocks + lock PC; `tuya` = Smart Life device command via tuya.py)
- `GET /api/dash/state` — `{muted, volume}` REAL state via `audio-state.py` (pycaw → CoreAudio IAudioEndpointVolume, polled every 5s into `realAudio`; remote-state.json is the fallback). Reads hardware-key mutes too — SendKeys could only write, never read.
- `GET /api/dash/nowplaying` — SMTC now-playing via `nowplaying.ps1` (WinRT PowerShell, 6s cache): `{title,artist,status,app}`
- `GET /api/pc/media?key=playpause|next|prev|volup|voldown|mute` — WScript.Shell SendKeys char codes (179/176/177/175/174/173), global, no focus needed. Mute flips `remoteState.muted`.

**Planner Hub proxy**: planner-hub is a local HTTP MCP server at `http://127.0.0.1:8378/mcp` (see `%APPDATA%\devin\mcp_config.json`). server.js `mcpCall(tool,args)` POSTs JSON-RPC `tools/call` and parses `result.content[0].text`. Works for `hub_tasks` (due filter: overdue|today|duenow|tomorrow|week|none — comma ok; status is SINGLE value only), `hub_update_task`, etc. Must be running (it's a Devin MCP sidecar — if tasks return errors, hub service is down).

**Mic recording (`/api/pc/rec`)**: dashboard "Voice note" panel → POST `{action:start|stop}` → `rec-mic.py` (sounddevice/PortAudio→WAV) → ffmpeg AAC → `Meetings\Inbox\Recording <ts>.m4a` (the Transcription Studio drop zone — `~\.gmail-mcp` creds are eng.a.redwan, unrelated). `rec.device` in config picks the mic by substring (default "C922" — **C922 is currently unplugged**, DeviceState 4; falls back to HyperX SoloCast). Why not dshow/openal/WASAPI: ALL user-mode audio enumeration returns ZERO capture endpoints on this box (ffmpeg dshow "could not enumerate", OpenAL empty, soundcard WASAPI `0x80070490`, no default input device) — PortAudio WDM-KS is the only path that sees mics. WDM-KS quirks: Realtek devices emit pinned 0x7FFF garbage, Intelligo VAC virtuals emit silence, blocking `read()` unsupported → use float32 callback→int16 WAV. Skip-list ranking lives in rec-mic.py. **Silence gate (`recFinalise`)**: every saved recording (PC or `/api/pc/rec-upload`) is probed — under 3 s (ffprobe) or mean volume under −70 dB (ffmpeg volumedetect) → moved to `tmp/quarantine/` instead of `Meetings\Inbox` (response `{skipped:"too short"|"silent"}`). Added after four test recordings reached n8n and produced garbage-titled Notion meetings ("needs-review-json-schema-*" slugs = title-generator prompt leak on silent audio).

Gotchas: `Page.navigate` times out on the pymobiledevice3 CDP shim — use `location.href=...` via Runtime.evaluate. hub_tasks `status` does NOT accept comma lists (only `due` does).

**Calendar (`GET /api/dash/events?days=N`)**: two sources, chosen by `calendar` in dashboard-config.json —
1. `calendar.msUser` (active) → **MS Graph** `calendarView` for `learn@kaizenacademy.com.au` (M365 tenant user — NOT Google as first assumed). Auth = client_credentials via `AZURE_TENANT_ID/CLIENT_ID/CLIENT_SECRET` loaded from the master .env path (never copied — `envGet()`). `Prefer: outlook.timezone="UTC"` normalizes to naive-UTC (append `Z` when parsing). Join links come from `onlineMeeting.joinUrl` or first URL in location. Token cached 50min, events cached 5min.
2. `calendar.icalUrl` (fallback) → hand-rolled ICS parser expanding RRULEs (FREQ DAILY/WEEKLY+BYDAY/MONTHLY, INTERVAL/COUNT/UNTIL; no EXDATE).

## Windows desktop build

`winapp/` — Electron shell (main.js + package.json, `electron@33` devDep); web files + ~143MB audio copied in. Rebuild:

```bash
cd winapp && npm install   # once
cd .. && npx -y @electron/packager winapp FlipClock --platform=win32 --arch=x64 --out=dist-exe --overwrite
```

Output: `dist-exe/FlipClock-win32-x64/FlipClock.exe` (portable folder, ~411MB). Caveat: `ELECTRON_RUN_AS_NODE=1` is set inside Devin/IDE shells — exe dies instantly if launched with it; it's fine double-clicked outside the IDE.

## Prayer audio troubleshooting (learned 2026-12-10)

If the tablets "don't call for prayer", check `/api/dev/all/status` FIRST — a remote `mute` persists indefinitely and silently blocks all Azan/audio even when the clock app is healthy. On 2026-12-10 both Samsung tablets had `azanEnabled:true`, `audioUnlocked:true`, correct prayer times, foreground clock, wake lock, and `lastAzanPrayer:'Fajr'`; `azanAudio.currentTime` exactly equalled the 188.410938s duration of `Minshawi.mp3`, proving Fajr Azan fired and played through, but Android media volume was 0 because `API all mute` had been invoked from phone `192.168.0.208` at `2026-12-08T09:32:17Z` (8:32 PM Melbourne). Restore with `/api/dev/all/unmute` (or `/vol?set=15`). Useful end-to-end test without waiting for a prayer: CDP-evaluate `checkAzanTrigger(0,'TriggerPathTest')`, confirm `azanAudio.paused===false`, then `silenceAzan()`.
