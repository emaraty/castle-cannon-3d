import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.emaraty.castlecannon3d"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.emaraty.castlecannon3d"
        minSdk = 26
        targetSdk = 34
        versionCode = 6
        versionName = "4.0.0"
    }

    signingConfigs {
        create("release") {
            enableV1Signing = true
            enableV2Signing = true
            val propsFile = file("../keystore/signing.properties")
            if (propsFile.exists()) {
                val props = Properties()
                propsFile.inputStream().use { props.load(it) }
                storeFile = file(props.getProperty("storeFile", "../keystore/castle_cannon_3d_release.jks"))
                storePassword = props.getProperty("storePassword", "")
                keyAlias = props.getProperty("keyAlias", "")
                keyPassword = props.getProperty("keyPassword", "")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            val relCfg = signingConfigs.getByName("release")
            if (relCfg.storeFile?.exists() == true) {
                signingConfig = relCfg
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Pure Android SDK WebView + Hardware WebGL2 acceleration (tiny APK, zero external crashes)
}
