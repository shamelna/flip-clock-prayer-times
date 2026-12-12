#!/system/bin/sh
# keyremap.sh — xiaomi-down (Mi TV) remote button remapper
# Reads raw key events from the "Xiaomi RC Consumer Control" device.
#
#   Mi/Xiaomi button (scancodes 399/580/150 -> BUTTON_4/5) -> Chromecast ambient
#   Netflix button  (scancodes 240/416 -> BUTTON_6)        -> YouTube
#   Prime button    (scancode 207     -> BUTTON_7)         -> Shafak TV
#
# partnercustomizer's GlobalKeyReceiver still receives the keycodes but its
# startAppByLauncherX() fails for everything on this firmware, so nothing else
# reacts. The mitvplus/netflix/prime stub packages are kept installed so the
# Play-Store fallback never fires.
#
# Match is deliberately loose: getevent -l may print the kl-resolved name
# (BUTTON_5) or the raw hex code (0x00000244 etc.) depending on toybox build.

DEV=/dev/input/event3
LOG=/data/local/tmp/keyremap.log
last=0

log() { echo "$(date '+%m-%d %H:%M:%S') $1" >> "$LOG"; }

throttle() {
  now=$(date +%s)
  [ $((now - last)) -lt 2 ] && return 0
  last=$now
  return 1
}

ambient() {
  am start -a com.mitv.gallery.action.SHOW_SCREENSAVER >/dev/null 2>&1
  # Sweep: if anything non-ambient lands on top (fallback Play Store /
  # mitvplus), kill it and re-enter ambient.
  ( sleep 1.2
    top=$(dumpsys activity activities | grep -m1 ResumedActivity)
    case "$top" in
      *com.android.vending*|*com.mitv.tvhome*)
        am force-stop com.android.vending >/dev/null 2>&1
        am force-stop com.mitv.tvhome.mitvplus >/dev/null 2>&1
        am start -a com.mitv.gallery.action.SHOW_SCREENSAVER >/dev/null 2>&1 ;;
    esac ) &
}

log "keyremap.sh started (pid $$)"

getevent -l "$DEV" 2>/dev/null | while IFS= read -r line; do
  case "$line" in
    *DOWN*)
      case "$line" in
        *BUTTON_6*|*00f0*|*01a0*)
          throttle || continue
          log "netflix key -> youtube [$line]"
          am start -n com.google.android.youtube.tv/com.google.android.apps.youtube.tv.activity.MainActivity >/dev/null 2>&1 ;;
        *BUTTON_7*|*00cf*)
          throttle || continue
          log "prime key -> shafak [$line]"
          am start -n com.shadeed.shafaktv/com.ibopro.ultra.MainActivity >/dev/null 2>&1 ;;
        *BUTTON_4*|*BUTTON_5*|*018f*|*0244*|*0096*)
          throttle || continue
          log "mi key -> ambient [$line]"
          ambient ;;
      esac ;;
  esac
done

log "getevent exited, restarting in 2s"
sleep 2
exec /system/bin/sh /data/local/tmp/keyremap.sh
