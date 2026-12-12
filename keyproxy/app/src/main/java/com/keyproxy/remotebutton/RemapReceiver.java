package com.keyproxy.remotebutton;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;

public class RemapReceiver extends BroadcastReceiver {

    private static final int KEYCODE_BUTTON_4 = 191; // Mi/Xiaomi key (scancode 399)
    private static final int KEYCODE_BUTTON_5 = 192; // Mi/Xiaomi key (scancodes 580/150)
    private static final int KEYCODE_BUTTON_6 = 193; // Netflix key
    private static final int KEYCODE_BUTTON_7 = 194; // Prime Video key

    private static final String ACTION_AMBIENT = "com.mitv.gallery.action.SHOW_SCREENSAVER";
    private static final String PKG_YOUTUBE = "com.google.android.youtube.tv";
    private static final String PKG_SHAFAK = "com.shadeed.shafaktv";

    private static long sLastLaunch = 0L;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!"android.intent.action.GLOBAL_BUTTON".equals(intent.getAction())) return;

        KeyEvent ev = Build.VERSION.SDK_INT >= 33
                ? intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT, KeyEvent.class)
                : intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
        if (ev == null) {
            Log.i("RemapReceiver", "no KeyEvent extra");
            return;
        }
        Log.i("RemapReceiver", "key=" + ev.getKeyCode() + " action=" + ev.getAction() + " repeat=" + ev.getRepeatCount());
        if (ev.getAction() != KeyEvent.ACTION_DOWN || ev.getRepeatCount() != 0) return;

        long now = System.currentTimeMillis();
        if (now - sLastLaunch < 1500) return;
        sLastLaunch = now;

        switch (ev.getKeyCode()) {
            case KEYCODE_BUTTON_6:
                launchPackage(context, PKG_YOUTUBE);
                break;
            case KEYCODE_BUTTON_7:
                launchPackage(context, PKG_SHAFAK);
                break;
            case KEYCODE_BUTTON_4:
            case KEYCODE_BUTTON_5:
                startAmbient(context);
                break;
        }
    }

    private void launchPackage(Context ctx, String pkg) {
        try {
            PackageManager pm = ctx.getPackageManager();
            Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
            if (i == null) i = pm.getLaunchIntentForPackage(pkg);
            if (i == null) {
                Log.i("RemapReceiver", "no launch intent for " + pkg);
                return;
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
            Log.i("RemapReceiver", "launched " + pkg);
        } catch (Throwable t) {
            Log.i("RemapReceiver", "launch failed " + pkg + ": " + t);
        }
    }

    private void startAmbient(final Context ctx) {
        final Intent i = new Intent(ACTION_AMBIENT).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            ctx.startActivity(i);
        } catch (Throwable ignored) {
        }
        // PartnerCustomizer falls back to opening Play Store when mitvplus is
        // absent; re-launch ambient on top once that settles.
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() {
                try {
                    ctx.startActivity(i);
                } catch (Throwable ignored) {
                }
            }
        }, 1200);
    }
}
