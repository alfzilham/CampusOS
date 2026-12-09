import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Release signing comes from android/android/key.properties (gitignored). There is
// no debug-signing fallback: a release build without it fails with a clear message.
val keystorePropertiesFile = rootProject.file("key.properties")
val keystoreProperties = Properties()
if (keystorePropertiesFile.exists()) {
    keystorePropertiesFile.inputStream().use { keystoreProperties.load(it) }
}
val requiredSigningKeys = listOf("storeFile", "storePassword", "keyAlias", "keyPassword")

gradle.taskGraph.whenReady {
    val releaseRequested = allTasks.any { Regex("^(assemble|bundle|package)Release$").matches(it.name) }
    if (releaseRequested) {
        if (!keystorePropertiesFile.exists()) {
            throw GradleException(
                "Release signing is not configured: android/android/key.properties is missing. " +
                    "Create it with storeFile, storePassword, keyAlias and keyPassword (never commit it). " +
                    "Release builds are never signed with the debug key."
            )
        }
        val missing = requiredSigningKeys.filter { keystoreProperties.getProperty(it).isNullOrBlank() }
        if (missing.isNotEmpty()) {
            throw GradleException("android/android/key.properties is missing: ${missing.joinToString(", ")}")
        }
        val storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
        if (!storeFile.exists()) {
            throw GradleException("Release keystore file from key.properties was not found: ${storeFile.path}")
        }
    }
}

android {
    namespace = "com.campusos.app"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.campusos.app"
        manifestPlaceholders["appAuthRedirectScheme"] = "com.campusos.app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            if (keystorePropertiesFile.exists() && requiredSigningKeys.all { !keystoreProperties.getProperty(it).isNullOrBlank() }) {
                storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
