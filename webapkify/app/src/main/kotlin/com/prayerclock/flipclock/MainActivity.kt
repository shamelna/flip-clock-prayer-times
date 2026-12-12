package com.prayerclock.flipclock

import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.RequiresApi
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature

/**
 * WebAPKify - generated MainActivity
 * Serves the bundled web app inside a hardware-accelerated, full-screen WebView.
 *
 * Runtime-requestable permissions enabled in webapkify.config.ts are checked on launch.
 * Missing permissions are requested once at startup before the initial WebView load.
 *
 * Screensaver behavior:
 * - Screen stays on (KEEP_SCREEN_ON + show-when-locked) while charging.
 * - Charger disconnected -> screen brightness forced to 100% and the web layer
 *   is notified so it can apply the inverted white theme.
 * - WebView renderer is kept at high priority and recreated if killed.
 */
class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private var launchState: Bundle? = null
    private var webViewInitialized = false

    private val runtimePermissions: List<String>
        get() = buildList {
            add("android.permission.ACCESS_FINE_LOCATION")
            add("android.permission.ACCESS_COARSE_LOCATION")
        }

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) {
        continueStartup()
    }

    private inner class PowerBridge {
        @JavascriptInterface
        fun isCharging(): Boolean = isDeviceCharging()
    }

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            when (intent.action) {
                Intent.ACTION_POWER_CONNECTED    -> applyPowerMode(charging = true)
                Intent.ACTION_POWER_DISCONNECTED -> applyPowerMode(charging = false)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        launchState = savedInstanceState

        window.setFlags(
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        )
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                or WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                or WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )
        applyImmersiveMode()

        webView = WebView(this)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        }
        setContentView(webView)

        registerPowerReceiver()
        requestBatteryOptExemption()
        requestLaunchPermissionsOrContinue()
    }

    private fun registerPowerReceiver() {
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(powerReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(powerReceiver, filter)
        }
    }

    private fun isDeviceCharging(): Boolean {
        val intent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        return status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
    }

    /** Brightness 100% when unplugged, system brightness when charging. */
    private fun applyPowerMode(charging: Boolean) {
        val attrs = window.attributes
        attrs.screenBrightness = if (charging) {
            WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        } else {
            1.0f
        }
        window.attributes = attrs

        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.__onPowerStateChanged && window.__onPowerStateChanged($charging)",
                null
            )
        }
    }

    @Suppress("DEPRECATION")
    private fun applyImmersiveMode() {
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or View.SYSTEM_UI_FLAG_FULLSCREEN
                or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        )
    }

    /** Prompts "Pin this app?" once the clock is up — while pinned,
     *  notifications can't pull focus and Home/Back are disabled. */
    private fun startKioskPin() {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager
        if (am.lockTaskModeState == android.app.ActivityManager.LOCK_TASK_MODE_NONE) {
            try {
                startLockTask()
            } catch (e: Exception) {
                // Not in foreground yet — retried on next onResume
            }
        }
    }

    /** Keeps the OS from killing the app process — the main cause of random closes. */
    private fun requestBatteryOptExemption() {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        if (!pm.isIgnoringBatteryOptimizations(packageName)) {
            try {
                startActivity(
                    Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:$packageName")
                    )
                )
            } catch (e: Exception) {
                // Some OEMs strip this intent — ignore and keep running
            }
        }
    }

    private fun requestLaunchPermissionsOrContinue() {
        val missingPermissions = runtimePermissions.filter { permission ->
            ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED
        }

        if (missingPermissions.isEmpty()) {
            continueStartup()
            return
        }

        permissionLauncher.launch(missingPermissions.toTypedArray())
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun continueStartup() {
        if (!webViewInitialized) {
            configureWebView()
            webViewInitialized = true
        }

        if (launchState != null) {
            webView.restoreState(launchState!!)
            launchState = null
            return
        }

        if (webView.url == null) {
            webView.loadUrl("file:///android_asset/www/index.html")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.javaScriptCanOpenWindowsAutomatically = false
        settings.domStorageEnabled = true
        settings.databaseEnabled = false
        settings.loadsImagesAutomatically = true
        settings.blockNetworkImage = false
        settings.blockNetworkLoads = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = false
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        settings.textZoom = 100
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.allowFileAccessFromFileURLs = false
        @Suppress("DEPRECATION")
        settings.allowUniversalAccessFromFileURLs = false
        settings.safeBrowsingEnabled = true
        settings.mixedContentMode = if (false) {
            WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        } else {
            WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
        settings.setGeolocationEnabled(true)

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String,
                callback: GeolocationPermissions.Callback,
            ) {
                callback.invoke(origin, true, false)
            }
        }
        // userAgentString: using system default

        if (WebViewFeature.isFeatureSupported(WebViewFeature.FORCE_DARK)) {
            WebSettingsCompat.setForceDark(settings, WebSettingsCompat.FORCE_DARK_AUTO)
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(settings, false)
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, false)

        webView.addJavascriptInterface(PowerBridge(), "PowerBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) {
                // Push the current power state once the page can receive it
                applyPowerMode(isDeviceCharging())
            }

            @RequiresApi(Build.VERSION_CODES.O)
            override fun onRenderProcessGone(
                view: WebView,
                detail: RenderProcessGoneDetail,
            ): Boolean {
                // The WebView renderer was killed (OEM battery killer / OOM).
                // Recreate it instead of leaving a dead screen.
                view.destroy()
                webView = WebView(this@MainActivity)
                webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
                setContentView(webView)
                webViewInitialized = false
                continueStartup()
                return true
            }
        }
    }

    override fun onResume() {
        super.onResume()
        applyImmersiveMode()
        applyPowerMode(isDeviceCharging())
        // Give the clock a moment to render before asking to pin
        if (::webView.isInitialized) {
            webView.postDelayed({ startKioskPin() }, 3000)
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) applyImmersiveMode()
    }

    override fun onDestroy() {
        try {
            unregisterReceiver(powerReceiver)
        } catch (e: Exception) {
            // Receiver may not have been registered if onCreate bailed early
        }
        super.onDestroy()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::webView.isInitialized) {
            webView.saveState(outState)
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
            return
        }

        @Suppress("DEPRECATION")
        super.onBackPressed()
    }
}
