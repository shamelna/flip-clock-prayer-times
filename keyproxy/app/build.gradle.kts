plugins {
    id("com.android.application")
}

android {
    namespace         = "com.keyproxy.remotebutton"
    compileSdk        = 35
    buildToolsVersion = "35.0.0"

    defaultConfig {
        applicationId = "com.keyproxy.remotebutton"
        minSdk        = 24
        targetSdk     = 35
        versionCode   = 1
        versionName   = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled   = false
            isShrinkResources = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.toVersion("17")
        targetCompatibility = JavaVersion.toVersion("17")
    }

    applicationVariants.all {
        val variant = this
        variant.outputs.all {
            val output = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            output.outputFileName = "RemoteRemap-${variant.buildType.name}.apk"
        }
    }
}
