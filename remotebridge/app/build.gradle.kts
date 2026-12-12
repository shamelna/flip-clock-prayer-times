plugins {
    id("com.android.application")
}

android {
    namespace         = "com.prayerclock.remotebridge"
    compileSdk        = 35
    buildToolsVersion = "35.0.0"

    defaultConfig {
        applicationId = "com.prayerclock.remotebridge"
        minSdk        = 21
        targetSdk     = 35
        versionCode   = 1
        versionName   = "1.0.0"
    }

    flavorDimensions += "remote"
    productFlavors {
        create("netflix") {
            applicationId = "com.prayerclock.remotebridge"
        }
        create("amazon") {
            applicationId = "com.amazon.amazonvideo.livingroom"
            versionCode   = 999999999
        }
    }

    buildTypes {
        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.toVersion("17")
        targetCompatibility = JavaVersion.toVersion("17")
    }
}
