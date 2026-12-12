package com.amazon.ignition;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;

public class IgnitionActivity extends Activity {
    private static final String TARGET_PKG = "com.shadeed.shafaktv";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        PackageManager pm = getPackageManager();
        Intent launch = pm.getLeanbackLaunchIntentForPackage(TARGET_PKG);
        if (launch == null) launch = pm.getLaunchIntentForPackage(TARGET_PKG);
        if (launch != null) {
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(launch);
        }
        finish();
    }
}
