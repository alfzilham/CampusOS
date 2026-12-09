# R8 rules for the CampusOS release build.

# flutter_appauth: AppAuth reflects over its own models and redirect activities.
-keep class net.openid.appauth.** { *; }
-dontwarn net.openid.appauth.**

# flutter_secure_storage: keep the plugin and its AndroidX security/crypto helpers.
-keep class com.it_nomads.fluttersecurestorage.** { *; }
-keep class androidx.security.crypto.** { *; }
-dontwarn androidx.security.crypto.**

# Optional annotation-only dependencies pulled in by crypto libraries.
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
-dontwarn org.checkerframework.**

# Play Core deferred components are not used.
-dontwarn com.google.android.play.core.**
