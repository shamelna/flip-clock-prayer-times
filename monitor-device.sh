#!/bin/bash
# Watchdog + telemetry logger for a kiosk clock tablet over wireless ADB.
# Usage: ./monitor-device.sh <adb-device-id> <logfile-prefix> [hours]
# Every 60s: logs resumed activity, pin state, process state, battery, wakefulness.
# If the clock process is dead -> relaunches it and marks the log.
ADB="/c/Users/eng_a/Android/Sdk/platform-tools/adb.exe"
DEV="$1"
PREFIX="${2:-device}"
HOURS="${3:-25}"
PKG="com.prayerclock.flipclock.debug"
ACT="$PKG/com.prayerclock.flipclock.MainActivity"
DIR="$(cd "$(dirname "$0")" && pwd)"
LOG="$DIR/monitor-$PREFIX.log"
LCAT="$DIR/logcat-$PREFIX.log"
END=$(( $(date +%s) + HOURS*3600 ))

echo "=== monitor started $(date '+%Y-%m-%d %H:%M:%S') — ${HOURS}h — $DEV ===" >> "$LOG"

# Continuous filtered logcat (reconnect loop) in background
(
  while [ "$(date +%s)" -lt "$END" ]; do
    "$ADB" -s "$DEV" logcat -v threadtime \
      ActivityManager:I ActivityTaskManager:I lmkd:I AndroidRuntime:E \
      "flipclock.debu:V" chromium:W \*:E >> "$LCAT" 2>/dev/null
    sleep 5
  done
) &
LCAT_PID=$!

while [ "$(date +%s)" -lt "$END" ]; do
  {
    echo "=== $(date '+%Y-%m-%d %H:%M:%S') ==="
    OUT=$("$ADB" -s "$DEV" shell "
      dumpsys activity activities | grep -oE 'mResumedActivity: ActivityRecord\\{[^ ]+ u0 [^ ]+|mLockTaskModeState=[A-Z_]+';
      dumpsys power | grep -oE 'getWakefulnessLocked\\(\\)=[A-Za-z]+';
      dumpsys battery | grep -E '^  (AC powered|USB powered|Wireless powered|status|level):';
      ps | grep $PKG | awk '{print \"proc=\"\$2}' || echo PROC_DEAD
    " 2>/dev/null | tr -d '\r')
    if [ -z "$OUT" ]; then
      echo "ADB_UNREACHABLE"
    else
      echo "$OUT"
      if echo "$OUT" | grep -q PROC_DEAD; then
        echo ">>> RELAUNCHING $PKG"
        "$ADB" -s "$DEV" shell am start -n "$ACT" 2>&1 | tr -d '\r' | head -2
      fi
    fi
  } >> "$LOG" 2>&1
  sleep 60
done

kill $LCAT_PID 2>/dev/null
echo "=== monitor ended $(date '+%Y-%m-%d %H:%M:%S') ===" >> "$LOG"
