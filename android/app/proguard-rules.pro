# Capacitor & Android WebView ProGuard / R8 Rules for ShikshaHub
-keep class com.getcapacitor.** { *; }
-keep class np.shikshahub.app.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes SourceFile,LineNumberTable
-keepattributes *Annotation*
-dontwarn com.google.errorprone.annotations.**
