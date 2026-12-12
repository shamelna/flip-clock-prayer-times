package com.prayerclock.remotebridge;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;
import java.net.HttpURLConnection;
import java.net.URL;

public class ForwardService extends AccessibilityService {
    private static final String PRIME   = "com.amazon.amazonvideo.livingroom";
    private static final String NETFLIX = "com.netflix.ninja";
    private static final String TARGET  = "com.shadeed.shafaktv";
    private static final String YOUTUBE = "com.google.android.youtube.tv";
    private static final String ACTION_AMBIENT = "com.mitv.gallery.action.SHOW_SCREENSAVER";
    private static final long   DELAY_MS = 700;

    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable forward = () -> launch(TARGET);

    @Override
    protected void onServiceConnected() {
        AccessibilityServiceInfo info = getServiceInfo();
        if (info != null) {
            info.flags |= AccessibilityServiceInfo.FLAG_REQUEST_FILTER_KEY_EVENTS;
            setServiceInfo(info);
        }
        Log.i("ForwardService", "connected flags=" + (info != null ? info.flags : -1));
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence pkg = e.getPackageName();
        if (pkg == null) return;
        h.removeCallbacks(forward);
        if (PRIME.equals(pkg.toString())) {
            h.postDelayed(forward, DELAY_MS);
        }
    }

    @Override
    protected boolean onKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        if (event.getAction() == KeyEvent.ACTION_DOWN)
            Log.i("ForwardService", "key=" + code);
        boolean ours = code == 193 || code == 194 || code == 191 || code == 192;
        if (!ours) return super.onKeyEvent(event);
        if (event.getAction() != KeyEvent.ACTION_DOWN || event.getRepeatCount() != 0) {
            return true; // swallow key-up/repeat so GlobalKey never fires
        }
        switch (code) {
            case 193: // Netflix button
                launch(YOUTUBE);
                return true;
            case 194: // Prime Video button
                launch(TARGET);
                return true;
            case 191: // Mi/Xiaomi button
            case 192:
                triggerAmbient();
                return true;
            default:
                return true;
        }
    }

    // Ask the PC server (which can adb-shell "service call dreams 1") to start
    // the configured Google ambient/screensaver on THIS device. Only the shell
    // user may call dreams(); apps are denied WRITE_DREAM_STATE.
    private void triggerAmbient() {
        new Thread(() -> {
            String[] servers = { "192.168.0.96", "192.168.0.4" };
            boolean ok = false;
            for (String host : servers) {
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(
                            "http://" + host + ":8787/api/dream").openConnection();
                    c.setConnectTimeout(1500);
                    c.setReadTimeout(3000);
                    int rc = c.getResponseCode();
                    Log.i("ForwardService", "dream api " + host + " -> " + rc);
                    c.disconnect();
                    if (rc == 200) { ok = true; break; }
                } catch (Throwable t) {
                    Log.i("ForwardService", "dream api " + host + " failed: " + t);
                }
            }
            if (!ok) miScreensaver();
        }).start();
    }

    private void miScreensaver() {
        final Intent i = new Intent(ACTION_AMBIENT).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        h.post(() -> {
            try { startActivity(i); } catch (Throwable ignored) {}
        });
    }

    private void launch(String pkg) {
        PackageManager pm = getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        if (i == null) i = pm.getLaunchIntentForPackage(pkg);
        if (i == null) {
            Log.i("ForwardService", "no launch intent for " + pkg);
            return;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try {
            startActivity(i);
            Log.i("ForwardService", "launched " + pkg);
        } catch (Throwable t) {
            Log.i("ForwardService", "launch failed " + pkg + ": " + t);
        }
    }

    @Override
    public void onInterrupt() {}
}
