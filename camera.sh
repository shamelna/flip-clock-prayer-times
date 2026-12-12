#!/usr/bin/env bash
# Toggle between the clock screensaver and the DroidCam IP-camera stream.
# Usage: ./camera.sh <living-up|living-down> <on|off|snap>
#   on   - stop clock (unpins), launch DroidCam front camera, stream on http://<ip>:4747/
#   off  - close DroidCam, relaunch clock (auto-pin prompt appears ~3s)
#   snap - grab one JPEG frame from the live stream into photos/

ADB="/c/Users/eng_a/Android/Sdk/platform-tools/adb.exe"
CLOCK_PKG=com.prayerclock.flipclock.debug
CLOCK_ACT=com.prayerclock.flipclock.MainActivity
CAM_PKG=com.dev47apps.droidcam
CAM_ACT=$CAM_PKG/.DroidCam

case "$1" in
  living-up)   DEV="192.168.0.34:5555"; IP=192.168.0.34 ;;
  living-down) DEV="192.168.0.126:5555"; IP=192.168.0.126 ;;
  *) echo "unknown device: $1"; exit 1 ;;
esac

case "$2" in
  on)
    "$ADB" -s "$DEV" shell "am force-stop $CLOCK_PKG; input keyevent 224; input keyevent 82; sleep 1; am start -n $CAM_ACT"
    sleep 4
    # tablet can re-lock during launch — wake+unlock again or DroidCam never binds :4747
    "$ADB" -s "$DEV" shell "input keyevent 224; input keyevent 82; sleep 0.5; input tap 1014 84; sleep 1.5; input tap 600 1013"   # switch cam -> Front
    echo "stream: http://$IP:4747/   mjpeg: http://$IP:4747/video"
    ;;
  off)
    "$ADB" -s "$DEV" shell "am force-stop $CAM_PKG; am start -n $CLOCK_PKG/$CLOCK_ACT"
    sleep 5
    # ensure pin engaged: auto-pin only fires on fresh onCreate; fall back to am task lock
    "$ADB" -s "$DEV" shell "
      state=\$(dumpsys activity | grep -o 'mLockTaskModeState=[A-Z_]*' | head -1 | cut -d= -f2)
      if [ \"\$state\" != 'PINNED' ]; then
        t=\$(dumpsys activity activities | grep -oE 'MainActivity t[0-9]+' | head -1 | grep -oE '[0-9]+')
        [ -n \"\$t\" ] && am task lock \$t
      fi"
    ;;
  snap)
    mkdir -p photos
    out="photos/$1_$(date +%H%M%S).jpg"
    ffmpeg -y -t 4 -i "http://$IP:4747/video" -frames:v 1 -update 1 "$out" 2>/dev/null && echo "$out"
    ;;
  *) echo "usage: $0 <device> <on|off|snap>"; exit 1 ;;
esac
