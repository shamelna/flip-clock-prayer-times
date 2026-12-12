/**
 * @file webapkify configuration file
 * @instructions Edit the properties below, then run: webapkify build [--release]
 * @details Hover over each property for more info.
 * @see https://npmjs.com/package/webapkify for full documentation
 */

import type { WebAPKifyConfig } from 'webapkify'

export default {
  // -- Identity
  appName: 'Flip Clock',
  appId: 'com.prayerclock.flipclock',
  versionCode: 1,
  versionName: '1.0.0',
  artifact: 'FlipClock',

  // -- Source
  webDir: './dist/web',

  // -- SDK
  minSdk: 21,
  compileSdk: 35,
  targetSdk: 35,
  buildToolsVersion: '35.0.0',

  // -- Build
  build: {
    jvmTarget: '17',
    minifyEnabled: false,
    shrinkResources: false,
  },

  // -- Icons
  icon: './icon-512.png',
  adaptiveIconBackground: '#0a0a0a',

  // -- App
  orientation: 'landscape',
  statusBar: 'transparent',
  themeColor: '#0a0a0a',
  backgroundColor: '#0a0a0a',
  keepScreenOn: true,
  hardwareAccelerated: true,

  // -- WebView
  webview: {
    javaScriptEnabled: true,
    domStorageEnabled: true,
    geolocationEnabled: true,
    loadsImagesAutomatically: true,
    mediaPlaybackRequiresUserGesture: false,
    safeBrowsingEnabled: true,
    useWideViewPort: true,
  },

  // -- Permissions
  permissions: {
    internet: true,
    networkState: true,
    fineLocation: true,
  },
} satisfies WebAPKifyConfig